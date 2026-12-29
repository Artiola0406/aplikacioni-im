import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import KartaPorosisePritje from '@/components/KartaPorosisePritje';
import {
  Badge,
  Banner,
  Button,
  Card,
  SegmentedControl,
  Skeleton,
  StateView,
} from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import { useFilloPergatitjen } from '@/hooks/useFilloPergatitjen';
import { formatEuro } from '@/lib';
import {
  formatOrderCode,
  formatOrderDate,
  getFulfillmentLabel,
  getStatusBadgeTone,
  getStatusLabel,
} from '@/lib/order-status';
import { getAdminOrders, ORDERS_PAGE_SIZE } from '@/lib/orders';
import { supabase } from '@/lib/supabase';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { OrderRow, OrderStatus } from '@/types';

const POLL_MS = 20_000;

type OrdersTab = 'pending' | 'active' | 'completed';

const TABS = [
  { value: 'pending', label: 'Në pritje' },
  { value: 'active', label: 'Aktive' },
  { value: 'completed', label: 'Të përfunduara' },
] as const;

const ACTIVE_STATUSES: OrderStatus[] = ['preparing', 'ready_for_delivery', 'on_the_way'];
const COMPLETED_STATUSES: OrderStatus[] = ['delivered', 'cancelled'];

const EMPTY_BY_TAB: Record<OrdersTab, { title: string; description: string }> = {
  pending: {
    title: 'Nuk ka porosi në pritje',
    description: 'Porositë e reja do të shfaqen këtu.',
  },
  active: {
    title: 'Nuk ka porosi aktive',
    description: 'Porositë në përgatitje ose në rrugë shfaqen këtu.',
  },
  completed: {
    title: 'Nuk ka porosi të përfunduara',
    description: 'Porositë e dorëzuara ose të anuluara shfaqen këtu.',
  },
};

function matchesTab(order: OrderRow, tab: OrdersTab): boolean {
  if (tab === 'pending') return order.status === 'pending';
  if (tab === 'active') return ACTIVE_STATUSES.includes(order.status);
  return COMPLETED_STATUSES.includes(order.status);
}

export default function AdminOrdersScreen() {
  const theme = useTheme();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [tab, setTab] = useState<OrdersTab>('pending');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ishteOfflineRef = useRef(false);
  const completedLimitRef = useRef(ORDERS_PAGE_SIZE);
  const [hasMore, setHasMore] = useState(false);
  const { isConnected, refresh: refreshNetwork } = useNetworkState();

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const loadOrders = useCallback(async (showLoading: boolean) => {
    if (!focusedRef.current) return;
    const requestId = ++requestIdRef.current;
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    try {
      const result = await getAdminOrders(completedLimitRef.current);

      if (!focusedRef.current || requestId !== requestIdRef.current) return;
      if (!result.ok) {
        setError(result.error);
      } else {
        setError(null);
        setOrders(result.orders);
        setHasMore(result.hasMore);
      }
    } catch (loadError) {
      if (!focusedRef.current || requestId !== requestIdRef.current) return;
      setError(
        shpjegoGabiminSupabase(
          loadError instanceof Error ? loadError.message : 'Gabim i papritur në rrjet.'
        )
      );
    } finally {
      if (focusedRef.current && requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const startPollingIfNeeded = useCallback(() => {
    if (pollTimerRef.current) return;
    if (!focusedRef.current) return;
    pollTimerRef.current = setInterval(() => {
      if (!focusedRef.current) return;
      void loadOrders(false);
    }, POLL_MS);
  }, [loadOrders]);

  const filteredOrders = useMemo(
    () => orders.filter(order => matchesTab(order, tab)),
    [orders, tab]
  );

  const tabOptions = useMemo(
    () =>
      TABS.map(option => {
        if (option.value === 'completed') return option;
        const count = orders.filter(order => matchesTab(order, option.value)).length;
        return count > 0 ? { value: option.value, label: `${option.label} (${count})` } : option;
      }),
    [orders]
  );

  const reloadSilently = useCallback(() => void loadOrders(false), [loadOrders]);
  const { startingId, startPreparing } = useFilloPergatitjen(reloadSilently);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      void loadOrders(true);

      const channel: RealtimeChannel = supabase
        .channel(`admin-orders-list-${Date.now()}`, {
          config: { postgres_changes_options: { wait: true } },
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          void loadOrders(false);
        })
        .subscribe(status => {
          if (!focusedRef.current) return;
          if (status === 'SUBSCRIBED') {
            void loadOrders(false);
          } else if (
            status === 'CHANNEL_ERROR' ||
            status === 'TIMED_OUT' ||
            status === 'CLOSED'
          ) {
            startPollingIfNeeded();
          }
        });

      startPollingIfNeeded();

      return () => {
        focusedRef.current = false;
        requestIdRef.current += 1;
        stopPolling();
        void supabase.removeChannel(channel);
      };
    }, [loadOrders, startPollingIfNeeded, stopPolling])
  );

  useEffect(() => {
    if (!isConnected) {
      ishteOfflineRef.current = true;
      return;
    }
    if (!ishteOfflineRef.current) return;
    ishteOfflineRef.current = false;
    void loadOrders(false);
  }, [isConnected, loadOrders]);

  const showMore = () => {
    completedLimitRef.current += ORDERS_PAGE_SIZE;
    void loadOrders(false);
  };

  const retry = () => {
    void refreshNetwork();
    void loadOrders(orders.length === 0);
  };

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Porositë</Text>
        <SegmentedControl options={tabOptions} value={tab} onChange={setTab} />

        {loading && orders.length === 0 ? (
          <View style={styles.skeletons} accessibilityLabel="Po ngarkohen porositë…">
            <Skeleton style={styles.skeleton} />
            <Skeleton style={styles.skeleton} />
            <Skeleton style={styles.skeleton} />
          </View>
        ) : error && orders.length === 0 ? (
          <View style={styles.center}>
            <StateView
              illustration={isConnected ? 'gabim' : 'offline'}
              title={isConnected ? 'Porositë nuk u ngarkuan' : 'Nuk ka internet'}
              description={error}
              action={{ label: 'Provo përsëri', onPress: retry }}
            />
          </View>
        ) : (
          <>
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
            <FlatList
              data={filteredOrders}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.list}
              refreshing={refreshing}
              onRefresh={() => void loadOrders(false)}
              ListFooterComponent={
                tab === 'completed' && hasMore ? (
                  <Button title="Shfaq më shumë" variant="ghost" loading={refreshing} onPress={showMore} />
                ) : undefined
              }
              ListEmptyComponent={
                <StateView
                  icon="receipt-outline"
                  title={EMPTY_BY_TAB[tab].title}
                  description={EMPTY_BY_TAB[tab].description}
                  action={{ label: 'Rifresko', onPress: () => void loadOrders(false) }}
                />
              }
              renderItem={({ item }) => {
                const fulfillmentType = item.fulfillment_type ?? 'delivery';
                if (item.status === 'pending') {
                  return (
                    <KartaPorosisePritje
                      order={item}
                      startingId={startingId}
                      offline={!isConnected}
                      onStart={orderId => void startPreparing(orderId)}
                    />
                  );
                }
                return (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: '/(admin)/order/[id]', params: { id: item.id } })
                    }
                  >
                    <Card style={styles.orderCard}>
                      <View style={styles.row}>
                        <Text style={[styles.orderCode, { color: theme.text }]}>
                          {formatOrderCode(item.id)} · {item.customer_name}
                        </Text>
                        <Text style={[styles.total, { color: theme.text }]}>
                          {formatEuro(item.total_cents)}
                        </Text>
                      </View>
                      <View style={styles.row}>
                        <Text style={[styles.meta, { color: theme.textSecondary }]}>
                          {getFulfillmentLabel(fulfillmentType)} · {formatOrderDate(item.created_at)}
                        </Text>
                        <Badge
                          label={getStatusLabel(item.status, fulfillmentType)}
                          tone={getStatusBadgeTone(item.status)}
                        />
                      </View>
                    </Card>
                  </Pressable>
                );
              }}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  center: { flex: 1, justifyContent: 'center' },
  skeletons: { gap: spacing.sm },
  skeleton: { height: 84, borderRadius: radius.large },
  list: { flexGrow: 1, paddingBottom: spacing.xl, gap: spacing.sm },
  orderCard: { gap: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  orderCode: { flex: 1, fontWeight: typography.weight.extraBold, fontSize: typography.size.body },
  meta: { flex: 1, fontSize: typography.size.small },
  total: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
});
