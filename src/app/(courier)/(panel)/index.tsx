import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';

import ButoniDil from '@/auth/ButoniDil';
import { useSesioni } from '@/auth/sesioni';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  OfflineBanner,
} from '@/components/ui';
import { useProfile } from '@/hooks/use-profile';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import { formatOrderCode, formatOrderDate, getStatusLabel } from '@/lib/order-status';
import {
  claimOrder,
  listAvailableDeliveryOrders,
  listMyActiveDeliveryOrders,
  POLL_MS,
  type AvailableDeliveryOrder,
  type MyCourierDeliveryOrder,
} from '@/lib/courier';
import { supabase } from '@/lib/supabase';
import { radius, spacing, typography, useTheme } from '@/theme';

type CourierTab = 'available' | 'mine';

const TAB_LABELS: Record<CourierTab, string> = {
  available: 'Të disponueshme',
  mine: 'Të miat',
};

export default function CourierPanelScreen() {
  const theme = useTheme();
  const { user } = useSesioni();
  const { profile } = useProfile();
  const [tab, setTab] = useState<CourierTab>('available');
  const [available, setAvailable] = useState<AvailableDeliveryOrder[]>([]);
  const [mine, setMine] = useState<MyCourierDeliveryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ishteOfflineRef = useRef(false);
  const { isConnected } = useNetworkState();

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Korrier';

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadData = useCallback(
    async (showLoading: boolean) => {
      if (!focusedRef.current) return;
      const userId = user?.id;
      if (!userId) {
        setError('Sesioni nuk u gjet.');
        setAvailable([]);
        setMine([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const requestId = ++requestIdRef.current;
      if (showLoading) setLoading(true);
      else setRefreshing(true);

      const [availableResult, mineResult] = await Promise.all([
        listAvailableDeliveryOrders(),
        listMyActiveDeliveryOrders(userId),
      ]);

      if (!focusedRef.current || requestId !== requestIdRef.current) return;

      const errors: string[] = [];
      if (!availableResult.ok) errors.push(availableResult.error);
      if (!mineResult.ok) errors.push(mineResult.error);

      if (errors.length > 0) {
        setError(errors[0]);
      } else {
        setError(null);
      }

      if (availableResult.ok) setAvailable(availableResult.data);

      if (mineResult.ok) setMine(mineResult.data);

      setLoading(false);
      setRefreshing(false);
    },
    [user?.id]
  );

  const startPolling = useCallback(() => {
    stopPolling();
    if (!focusedRef.current) return;
    pollTimerRef.current = setInterval(() => {
      if (!focusedRef.current) return;
      void loadData(false);
    }, POLL_MS);
  }, [loadData, stopPolling]);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      void loadData(true);

      const channel: RealtimeChannel = supabase
        .channel(`courier-panel-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          void loadData(false);
        })
        .subscribe();

      startPolling();

      return () => {
        focusedRef.current = false;
        requestIdRef.current += 1;
        stopPolling();
        void supabase.removeChannel(channel);
      };
    }, [loadData, startPolling, stopPolling])
  );

  useEffect(() => {
    if (!isConnected) {
      ishteOfflineRef.current = true;
      return;
    }
    if (!ishteOfflineRef.current) return;
    ishteOfflineRef.current = false;
    void loadData(false);
  }, [isConnected, loadData]);

  const handleClaim = async (orderId: string) => {
    setClaimingId(orderId);
    const result = await claimOrder(orderId);
    setClaimingId(null);
    if (!result.ok) {
      Alert.alert('Nuk u mor', result.error);
      void loadData(false);
      return;
    }
    router.push(`/(courier)/order/${orderId}` as Href);
  };

  const heroCard = (
    <Card style={[styles.heroCard, { backgroundColor: theme.primarySurface, borderWidth: 0 }]}>
      <Text style={[styles.heroEyebrow, { color: theme.primary }]}>Paneli i korrierit</Text>
      <Text style={[styles.heroTitle, { color: theme.text }]}>Përshëndetje, {displayName}</Text>
      <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
        Merr porosi të reja ose vazhdo dërgesën aktive. Adresa dhe telefoni shfaqen vetëm për porositë
        e marra.
      </Text>
      <Pressable
        onPress={() => router.push('/(courier)/profile' as Href)}
        style={[styles.profileLink, { backgroundColor: theme.surface }]}
        accessibilityRole="button"
      >
        <Text style={[styles.profileLinkText, { color: theme.primary }]}>
          Profili dhe njoftimet
        </Text>
      </Pressable>
      <ButoniDil confirm style={styles.logoutBtn} />
    </Card>
  );

  const tabRow = (
    <View style={[styles.tabRow, { backgroundColor: theme.surfaceMuted }]}>
      {(Object.keys(TAB_LABELS) as CourierTab[]).map(key => {
        const selected = tab === key;
        return (
          <Pressable
            key={key}
            onPress={() => setTab(key)}
            style={[styles.tab, selected && { backgroundColor: theme.primary }]}
          >
            <Text
              style={[
                styles.tabText,
                { color: selected ? theme.onPrimary : theme.textSecondary },
              ]}
            >
              {TAB_LABELS[key]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const listHeader = (
    <View style={styles.headerBlock}>
      <OfflineBanner />
      {error && isConnected ? <Banner variant="error" message={error} /> : null}
      {heroCard}
      {tabRow}
      {tab === 'available' ? (
        <Text style={[styles.hint, { color: theme.textSecondary }]}>
          Vetëm totali dhe koha — pa të dhëna personale derisa të shtypësh «Merre porosinë».
        </Text>
      ) : null}
    </View>
  );

  if (loading && available.length === 0 && mine.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          {heroCard}
          {tabRow}
          <LoadingState label="Po ngarkohen porositë…" />
        </View>
      </View>
    );
  }

  if (error && available.length === 0 && mine.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <OfflineBanner />
          {heroCard}
          {tabRow}
          <ErrorState message={error} onRetry={() => void loadData(true)} />
        </View>
      </View>
    );
  }

  if (tab === 'available') {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <FlatList
          data={available}
          keyExtractor={item => item.id}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={() => void loadData(false)}
          ListEmptyComponent={
            <EmptyState
              icon="bicycle-outline"
              title="Nuk ka porosi të disponueshme"
              description="Porositë gati për dërgesë do të shfaqen këtu."
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.orderCard}>
              <Text style={[styles.orderCode, { color: theme.text }]}>
                {formatOrderCode(item.id)}
              </Text>
              <Text style={[styles.total, { color: theme.primary }]}>
                {formatEuro(item.total_cents)}
              </Text>
              <Text style={[styles.date, { color: theme.textSecondary }]}>
                {formatOrderDate(item.created_at)}
              </Text>
              <Button
                title={claimingId === item.id ? 'Duke marrë…' : 'Merre porosinë'}
                loading={claimingId === item.id}
                disabled={claimingId !== null && claimingId !== item.id}
                onPress={() => void handleClaim(item.id)}
                style={styles.claimBtn}
              />
            </Card>
          )}
        />
      </View>
    );
  }

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <FlatList
        data={mine}
        keyExtractor={item => item.id}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={() => void loadData(false)}
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title="Nuk ke porosi aktive"
            description="Porositë që merr shfaqen këtu derisa të dorëzohen."
          />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/(courier)/order/${item.id}` as Href)}>
            <Card style={styles.orderCard}>
              <View style={styles.row}>
                <Text style={[styles.orderCode, { color: theme.text }]}>
                  {formatOrderCode(item.id)}
                </Text>
                <Badge label={getStatusLabel(item.status, 'delivery')} tone="neutral" />
              </View>
              {item.delivery_address ? (
                <Text style={[styles.address, { color: theme.textSecondary }]} numberOfLines={2}>
                  {item.delivery_address}
                </Text>
              ) : null}
              <Text style={[styles.date, { color: theme.textSecondary }]}>
                {formatOrderDate(item.created_at)}
              </Text>
              <Text style={[styles.total, { color: theme.text }]}>
                {formatEuro(item.total_cents)}
              </Text>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: spacing.md },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  headerBlock: { paddingTop: spacing.xs, marginBottom: spacing.sm },
  heroCard: {
    borderRadius: radius.large,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  heroEyebrow: {
    fontSize: typography.size.caption,
    fontWeight: typography.weight.bold,
    textTransform: 'uppercase',
  },
  heroTitle: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
  },
  heroSubtitle: { fontSize: typography.size.small, lineHeight: 20 },
  profileLink: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
    borderRadius: radius.medium,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  profileLinkText: { fontWeight: typography.weight.bold, fontSize: typography.size.small },
  logoutBtn: { marginTop: spacing.sm, alignSelf: 'flex-start' },
  tabRow: {
    flexDirection: 'row',
    borderRadius: radius.medium,
    padding: spacing.xxs,
    marginBottom: spacing.sm,
    gap: spacing.xxs,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.small,
    alignItems: 'center',
  },
  tabText: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  hint: { fontSize: typography.size.small, marginBottom: spacing.sm, lineHeight: 18 },
  orderCard: { marginBottom: spacing.sm, gap: spacing.xxs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  orderCode: { fontWeight: typography.weight.bold, fontSize: typography.size.body },
  address: { fontSize: typography.size.small, lineHeight: 18 },
  total: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  date: { fontSize: typography.size.caption },
  claimBtn: { marginTop: spacing.sm },
});