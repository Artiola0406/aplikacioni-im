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
import { Ionicons } from '@expo/vector-icons';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { useSesioni } from '@/auth/sesioni';
import {
  Badge,
  Banner,
  Button,
  Card,
  SegmentedControl,
  Skeleton,
  StateView,
} from '@/components/ui';
import { useProfile } from '@/hooks/use-profile';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import {
  formatOrderCode,
  formatOrderDate,
  getStatusBadgeTone,
  getStatusLabel,
} from '@/lib/order-status';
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

const TABS = [
  { value: 'available', label: 'Të disponueshme' },
  { value: 'mine', label: 'Të miat' },
] as const;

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
  const { isConnected, refresh: refreshNetwork } = useNetworkState();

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

  const retry = () => {
    void refreshNetwork();
    void loadData(available.length === 0 && mine.length === 0);
  };

  const tabOptions = TABS.map(option => {
    const count = option.value === 'available' ? available.length : mine.length;
    return count > 0 ? { value: option.value, label: `${option.label} (${count})` } : option;
  });

  const header = (
    <View style={styles.headerBlock}>
      <Text accessibilityRole="header" style={[styles.greeting, { color: theme.text }]}>
        Përshëndetje, {displayName}
      </Text>
      <SegmentedControl options={tabOptions} value={tab} onChange={setTab} />
    </View>
  );

  const listHeader = (
    <View style={styles.headerBlock}>
      {header}
      {!isConnected ? (
        <Banner
          variant="offline"
          title="Nuk ka internet"
          message="Po shfaqen porositë e ngarkuara më parë."
          actionLabel="Provo përsëri"
          onAction={retry}
        />
      ) : error ? (
        <Banner variant="error" message={error} actionLabel="Provo përsëri" onAction={retry} />
      ) : null}
      {tab === 'available' ? (
        <View style={styles.hintRow}>
          <Ionicons name="lock-closed-outline" size={18} color={theme.textSecondary} />
          <Text style={[styles.hint, { color: theme.textSecondary }]}>
            Adresa dhe telefoni shfaqen pasi ta marrësh porosinë.
          </Text>
        </View>
      ) : null}
    </View>
  );

  const emptyState = error ? undefined : (
    <StateView
      icon="bicycle-outline"
      title="S'ka porosi për momentin"
      description={
        tab === 'available'
          ? 'Porositë gati për dërgesë do të shfaqen këtu.'
          : 'Porositë që merr shfaqen këtu derisa të dorëzohen.'
      }
      action={{ label: 'Rifresko', onPress: () => void loadData(false) }}
    />
  );

  if (loading && available.length === 0 && mine.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.list}>
          {header}
          <View style={styles.skeletons} accessibilityLabel="Po ngarkohen porositë…">
            <Skeleton style={styles.skeleton} />
            <Skeleton style={styles.skeleton} />
          </View>
        </View>
      </View>
    );
  }

  if (error && available.length === 0 && mine.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={[styles.list, styles.fill]}>
          {header}
          <View style={styles.center}>
            <StateView
              illustration={isConnected ? 'gabim' : 'offline'}
              title={isConnected ? 'Porositë nuk u ngarkuan' : 'Nuk ka internet'}
              description={error}
              action={{ label: 'Provo përsëri', onPress: retry }}
            />
          </View>
        </View>
      </View>
    );
  }

  const amount = (totalCents: number, createdAt: string) => (
    <View style={styles.amountRow}>
      <View style={styles.amount}>
        <Text style={[styles.caption, { color: theme.textSecondary }]}>Për arkëtim</Text>
        <Text style={[styles.total, { color: theme.text }]}>{formatEuro(totalCents)}</Text>
      </View>
      <View style={styles.time}>
        <Ionicons name="time-outline" size={16} color={theme.textSecondary} />
        <Text style={[styles.caption, { color: theme.textSecondary }]}>{formatOrderDate(createdAt)}</Text>
      </View>
    </View>
  );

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
          ListEmptyComponent={emptyState}
          renderItem={({ item }) => (
            <Card style={styles.orderCard}>
              <View style={styles.row}>
                <Text style={[styles.orderCode, { color: theme.text }]}>
                  Porosia {formatOrderCode(item.id)}
                </Text>
                <Badge label={getStatusLabel('ready_for_delivery', 'delivery')} tone="success" />
              </View>
              {amount(item.total_cents, item.created_at)}
              <Button
                title={claimingId === item.id ? 'Duke marrë…' : 'Merre porosinë'}
                loading={claimingId === item.id}
                disabled={!isConnected || (claimingId !== null && claimingId !== item.id)}
                onPress={() => void handleClaim(item.id)}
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
        ListEmptyComponent={emptyState}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push(`/(courier)/order/${item.id}` as Href)}
          >
            <Card style={styles.orderCard}>
              <View style={styles.row}>
                <Text style={[styles.orderCode, { color: theme.text }]}>
                  Porosia {formatOrderCode(item.id)}
                </Text>
                <Badge
                  label={getStatusLabel(item.status, 'delivery')}
                  tone={getStatusBadgeTone(item.status)}
                />
              </View>
              {item.delivery_address ? (
                <Text style={[styles.address, { color: theme.textSecondary }]} numberOfLines={2}>
                  {item.delivery_address}
                </Text>
              ) : null}
              {amount(item.total_cents, item.created_at)}
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1 },
  center: { flex: 1, justifyContent: 'center' },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl, gap: spacing.sm },
  headerBlock: { paddingTop: spacing.sm, gap: spacing.sm },
  greeting: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  hint: { flex: 1, fontSize: typography.size.small },
  skeletons: { gap: spacing.sm },
  skeleton: { height: 180, borderRadius: radius.large },
  orderCard: { gap: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  orderCode: { flex: 1, fontWeight: typography.weight.extraBold, fontSize: typography.size.body },
  address: { fontSize: typography.size.small },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  amount: { gap: spacing.xxs },
  total: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  caption: { fontSize: typography.size.small },
  time: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
