import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ButoniDil from '@/auth/ButoniDil';
import { useSesioni } from '@/auth/sesioni';
import { formatMoney } from '@/config/restaurant';
import { useProfile } from '@/hooks/use-profile';
import {
  claimOrder,
  listAvailableDeliveryOrders,
  listMyActiveClaimedOrders,
  type AvailableDeliveryOrder,
  type ClaimedActiveOrder,
} from '@/lib/courier';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/types';

export default function CourierAvailableOrdersScreen() {
  const { user } = useSesioni();
  const { profile } = useProfile();
  const [available, setAvailable] = useState<AvailableDeliveryOrder[]>([]);
  const [active, setActive] = useState<ClaimedActiveOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Korrier';

  const load = useCallback(async () => {
    if (!user?.id) {
      setError('Sesioni nuk u gjet.');
      setAvailable([]);
      setActive([]);
      setLoading(false);
      return;
    }

    const [availableResult, activeResult] = await Promise.all([
      listAvailableDeliveryOrders(),
      listMyActiveClaimedOrders(user.id),
    ]);

    if (!availableResult.ok) {
      setError(availableResult.error);
      setAvailable([]);
    } else {
      setError(null);
      setAvailable(availableResult.data);
    }

    if (activeResult.ok) {
      setActive(activeResult.data);
    } else if (availableResult.ok) {
      setError(activeResult.error);
    }

    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void load();
    }, [load])
  );

  const onRefresh = () => {
    setRefreshing(true);
    void load();
  };

  const handleClaim = async (orderId: string) => {
    setClaimingId(orderId);
    const result = await claimOrder(orderId);
    setClaimingId(null);
    if (!result.ok) {
      Alert.alert('Nuk u mor', result.error);
      void load();
      return;
    }
    router.push(`/(courier)/order/${orderId}` as Href);
  };

  const openOrder = (orderId: string) => {
    router.push(`/(courier)/order/${orderId}` as Href);
  };

  const statusLabel = (status: string) => {
    const key = status as OrderStatus;
    return ORDER_STATUS_LABELS[key] ?? status;
  };

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>Paneli i shoferit</Text>
        <Text style={styles.heroTitle}>Përshëndetje, {displayName}</Text>
        <Text style={styles.heroSubtitle}>
          Merr porosi të reja ose vazhdo dërgesën aktive. Adresa dhe telefoni shfaqen vetëm për porositë e
          marra.
        </Text>
        <ButoniDil confirm style={styles.logoutBtn} />
      </View>

      <Text style={styles.sectionTitle}>Dërgesat e mia</Text>
      {loading ? null : active.length === 0 ? (
        <View style={styles.emptySection}>
          <Text style={styles.muted}>Nuk ke dërgesa aktive tani.</Text>
        </View>
      ) : (
        active.map(item => (
          <Pressable key={item.id} style={styles.activeCard} onPress={() => openOrder(item.id)}>
            <View style={styles.rowBetween}>
              <Text style={styles.meta}>Porosi #{item.id.slice(0, 8)}</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>{statusLabel(item.status)}</Text>
              </View>
            </View>
            <Text style={styles.address} numberOfLines={2}>
              {item.delivery_address}
            </Text>
            <Text style={styles.total}>{formatMoney(item.total_cents)}</Text>
            <Text style={styles.linkAction}>Hap dërgesën →</Text>
          </Pressable>
        ))
      )}

      <Text style={[styles.sectionTitle, styles.sectionTitleSpaced]}>Të lira për marrje</Text>
      <Text style={styles.hint}>
        Vetëm totali dhe koha — pa të dhëna personale derisa të shtypësh &quot;Merr porosinë&quot;.
      </Text>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#EE6C3A" />
          <Text style={styles.muted}>Po ngarkohen porositë…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && available.length === 0 && active.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <ScrollView contentContainerStyle={styles.errorScroll}>
          {listHeader}
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={styles.retry} onPress={() => void load()}>
              <Text style={styles.retryText}>Riprovo</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={available}
        keyExtractor={item => item.id}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#EE6C3A" />}
        ListEmptyComponent={
          <Text style={styles.muted}>Nuk ka porosi të lira për korrier në këtë moment.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.meta}>Porosi #{item.id.slice(0, 8)}</Text>
            <Text style={styles.total}>{formatMoney(item.total_cents)}</Text>
            <Text style={styles.date}>{new Date(item.created_at).toLocaleString('sq-AL')}</Text>
            <Pressable
              style={[styles.claimBtn, claimingId === item.id && styles.disabled]}
              disabled={claimingId !== null}
              onPress={() => void handleClaim(item.id)}
            >
              <Text style={styles.claimText}>
                {claimingId === item.id ? 'Duke marrë…' : 'Merr porosinë'}
              </Text>
            </Pressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F4F4F6' },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  headerBlock: { paddingTop: 8 },
  heroCard: {
    backgroundColor: '#111827',
    borderRadius: 16,
    padding: 18,
    marginBottom: 20,
  },
  heroEyebrow: { color: '#9CA3AF', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 6 },
  heroSubtitle: { color: '#D1D5DB', marginTop: 8, lineHeight: 20, fontSize: 14 },
  logoutBtn: { marginTop: 16, backgroundColor: '#EE6C3A' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: '#111827', marginBottom: 8 },
  sectionTitleSpaced: { marginTop: 8 },
  hint: { color: '#6B7280', fontSize: 13, marginBottom: 12, lineHeight: 18 },
  emptySection: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
  },
  center: { padding: 16, alignItems: 'center' },
  errorScroll: { paddingHorizontal: 16, paddingBottom: 32 },
  error: { color: '#b91c1c', textAlign: 'center', marginBottom: 12 },
  retry: { backgroundColor: '#EE6C3A', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
  retryText: { color: '#fff', fontWeight: '700' },
  muted: { textAlign: 'center', color: '#6B7280', marginTop: 8 },
  activeCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#EE6C3A',
  },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  meta: { fontWeight: '800', color: '#111827' },
  statusPill: { backgroundColor: '#FEF3C7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusPillText: { color: '#92400E', fontWeight: '700', fontSize: 12 },
  address: { color: '#374151', marginTop: 8, lineHeight: 20 },
  total: { color: '#EE6C3A', fontWeight: '800', fontSize: 18, marginTop: 6 },
  date: { color: '#6B7280', marginTop: 4, fontSize: 12 },
  linkAction: { color: '#EE6C3A', fontWeight: '800', marginTop: 10 },
  claimBtn: {
    marginTop: 12,
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  claimText: { color: '#fff', fontWeight: '800' },
  disabled: { opacity: 0.6 },
});