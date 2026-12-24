import { router, useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import GjendjaGabim from '@/components/GjendjaGabim';
import { Badge, Banner, Card, EmptyState, LoadingState, OfflineBanner } from '@/components/ui';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import {
  formatOrderCode,
  formatOrderDate,
  getFulfillmentLabel,
  getStatusBadgeTone,
  getStatusLabel,
} from '@/lib/order-status';
import { supabase } from '@/lib/supabase';
import { spacing, typography, useTheme } from '@/theme';
import type { OrderRow, OrderStatus } from '@/types';

const POLL_MS = 20_000;

type OrdersTab = 'pending' | 'active' | 'completed';

const TAB_LABELS: Record<OrdersTab, string> = {
  pending: 'Në pritje',
  active: 'Aktive',
  completed: 'Të përfunduara',
};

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
  const tabBarHeight = useBottomTabBarHeight();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [tab, setTab] = useState<OrdersTab>('pending');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const realtimeSubscribedRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const ishteOfflineRef = useRef(false);
  const { isConnected } = useNetworkState();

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
      const { data, error: dbError } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (!focusedRef.current || requestId !== requestIdRef.current) return;
      if (dbError) {
        setError(shpjegoGabiminSupabase(dbError.message));
      } else {
        setError(null);
        setOrders((data ?? []) as OrderRow[]);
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
    stopPolling();
    if (!focusedRef.current || realtimeSubscribedRef.current) return;
    pollTimerRef.current = setInterval(() => {
      if (realtimeSubscribedRef.current) {
        stopPolling();
        return;
      }
      void loadOrders(false);
    }, POLL_MS);
  }, [loadOrders, stopPolling]);

  const filteredOrders = useMemo(
    () => orders.filter(order => matchesTab(order, tab)),
    [orders, tab]
  );

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      realtimeSubscribedRef.current = false;
      void loadOrders(true);

      const channel: RealtimeChannel = supabase
        .channel(`admin-orders-list-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          void loadOrders(false);
        })
        .subscribe(status => {
          if (!focusedRef.current) return;
          realtimeSubscribedRef.current = status === 'SUBSCRIBED';
          if (status === 'SUBSCRIBED') {
            stopPolling();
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
        realtimeSubscribedRef.current = false;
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

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <View style={[styles.tabRow, { backgroundColor: theme.surfaceMuted }]}>
          {(Object.keys(TAB_LABELS) as OrdersTab[]).map(key => {
            const selected = tab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setTab(key)}
                style={[
                  styles.tab,
                  selected && { backgroundColor: theme.primary },
                ]}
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

        {loading && orders.length === 0 ? (
          <LoadingState label="Po ngarkohen porositë..." />
        ) : error && orders.length === 0 ? (
          <GjendjaGabim message={error} onRetry={() => void loadOrders(true)} />
        ) : (
          <>
            <OfflineBanner />
            {error && isConnected ? <Banner variant="error" message={error} /> : null}
            <FlatList
            data={filteredOrders}
            keyExtractor={item => item.id}
            contentContainerStyle={[styles.list, { paddingBottom: tabBarHeight + spacing.lg }]}
            refreshing={refreshing}
            onRefresh={() => void loadOrders(false)}
            ListEmptyComponent={
              <EmptyState
                icon="receipt-outline"
                title={EMPTY_BY_TAB[tab].title}
                description={EMPTY_BY_TAB[tab].description}
              />
            }
            renderItem={({ item }) => {
              const fulfillmentType = item.fulfillment_type ?? 'delivery';
              return (
                <Pressable
                  onPress={() =>
                    router.push({ pathname: '/(admin)/order/[id]', params: { id: item.id } })
                  }
                >
                  <Card style={styles.orderCard}>
                    <View style={styles.row}>
                      <Text style={[styles.orderCode, { color: theme.text }]}>
                        {formatOrderCode(item.id)}
                      </Text>
                      {tab !== 'pending' ? (
                        <Badge
                          label={getStatusLabel(item.status, fulfillmentType)}
                          tone={getStatusBadgeTone(item.status)}
                        />
                      ) : null}
                    </View>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {getFulfillmentLabel(fulfillmentType)} · {item.customer_name}
                    </Text>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {formatOrderDate(item.created_at)}
                    </Text>
                    <Text style={[styles.total, { color: theme.text }]}>
                      {formatEuro(item.total_cents)}
                    </Text>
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
  container: { flex: 1, padding: spacing.md },
  tabRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: spacing.xxs,
    marginBottom: spacing.md,
    gap: spacing.xxs,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabText: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  list: { paddingBottom: spacing.xl, gap: spacing.sm },
  orderCard: { marginBottom: spacing.sm, gap: spacing.xxs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderCode: { fontWeight: typography.weight.bold, fontSize: typography.size.body },
  meta: { fontSize: typography.size.small },
  total: { marginTop: spacing.xs, fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
});