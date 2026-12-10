import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import OrderStatusStepper from '@/components/OrderStatusStepper';
import { formatMoney } from '@/config/restaurant';
import { supabase } from '@/lib/supabase';
import {
  ORDER_STATUS_LABELS,
  type CourierLocationRow,
  type OrderItemRow,
  type OrderRow,
  type OrderStatus,
} from '@/types';

const MAX_REALTIME_RETRIES = 5;

export default function CustomerOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [courierLocation, setCourierLocation] = useState<CourierLocationRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [realtimeHint, setRealtimeHint] = useState<string | null>(null);
  const fetchInFlightRef = useRef(false);
  const fetchGenRef = useRef(0);
  const mountedRef = useRef(true);

  const fetchSnapshot = useCallback(async (options?: { force?: boolean }) => {
    if (!id) return;
    if (fetchInFlightRef.current && !options?.force) return;

    const gen = ++fetchGenRef.current;
    fetchInFlightRef.current = true;

    try {
      const [
        { data: orderData, error: orderError },
        { data: itemsData, error: itemsError },
        { data: locData, error: locError },
      ] = await Promise.all([
        supabase.from('orders').select('*').eq('id', id).maybeSingle(),
        supabase.from('order_items').select('*').eq('order_id', id),
        supabase.from('courier_locations').select('*').eq('order_id', id).maybeSingle(),
      ]);

      if (!mountedRef.current || gen !== fetchGenRef.current) return;

      if (orderError || itemsError) {
        setError(shpjegoGabiminSupabase(orderError?.message ?? itemsError?.message ?? 'Gabim'));
        return;
      }
      if (!orderData) {
        setError('Porosia nuk u gjet.');
        return;
      }
      setError(null);
      setOrder(orderData as OrderRow);
      setItems((itemsData ?? []) as OrderItemRow[]);
      if (!locError && locData) {
        setCourierLocation(locData as CourierLocationRow);
      } else if (!locData) {
        setCourierLocation(null);
      }
    } catch (err) {
      if (!mountedRef.current || gen !== fetchGenRef.current) return;
      setError(
        err instanceof Error
          ? err.message
          : 'Ndodhi një gabim i papritur gjatë ngarkimit të porosisë.'
      );
    } finally {
      if (gen === fetchGenRef.current) {
        fetchInFlightRef.current = false;
      }
    }
  }, [id]);

  useEffect(() => {
    mountedRef.current = true;
    async function initialLoad() {
      await fetchSnapshot({ force: true });
      if (mountedRef.current) setLoading(false);
    }
    void initialLoad();
    return () => {
      mountedRef.current = false;
      fetchGenRef.current += 1;
    };
  }, [fetchSnapshot]);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    let channel: RealtimeChannel | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;

    const clearReconnectTimer = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
    };

    const teardownChannel = () => {
      if (channel) {
        void supabase.removeChannel(channel);
        channel = null;
      }
    };

    const scheduleReconnect = () => {
      if (cancelled) return;
      if (retryAttempt >= MAX_REALTIME_RETRIES) {
        setRealtimeHint(
          'Lidhja live dështoi pas disa provave. Përdor Rifresko për të përditësuar manualisht.'
        );
        return;
      }
      const delay = Math.min(1000 * 2 ** retryAttempt, 16_000);
      retryAttempt += 1;
      setRealtimeHint(`Duke u rilidhur… (përpjekja ${retryAttempt}/${MAX_REALTIME_RETRIES})`);
      clearReconnectTimer();
      reconnectTimer = setTimeout(() => {
        if (!cancelled) subscribe();
      }, delay);
    };

    const subscribe = () => {
      teardownChannel();
      channel = supabase
        .channel(`customer-order-${id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders', filter: `id=eq.${id}` },
          payload => {
            if (cancelled) return;
            if (payload.new && typeof payload.new === 'object') {
              setOrder(payload.new as OrderRow);
              setRealtimeHint(null);
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'courier_locations', filter: `order_id=eq.${id}` },
          payload => {
            if (cancelled) return;
            if (payload.new && typeof payload.new === 'object') {
              setCourierLocation(payload.new as CourierLocationRow);
            }
          }
        )
        .subscribe(status => {
          if (cancelled) return;
          if (status === 'SUBSCRIBED') {
            retryAttempt = 0;
            setRealtimeHint(null);
            void fetchSnapshot({ force: true });
            return;
          }
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            scheduleReconnect();
          }
        });
    };

    subscribe();

    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void fetchSnapshot({ force: true });
      }
    });

    return () => {
      cancelled = true;
      clearReconnectTimer();
      teardownChannel();
      appSub.remove();
    };
  }, [fetchSnapshot, id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ActivityIndicator size="large" color="#EE6C3A" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.error}>{error ?? 'Gabim'}</Text>
        <Pressable style={styles.retry} onPress={() => void fetchSnapshot({ force: true })}>
          <Text style={styles.retryText}>Rifresko</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const status = order.status as OrderStatus;

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ title: 'Detajet e porosisë', headerShown: true }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.statusTitle}>{ORDER_STATUS_LABELS[status] ?? status}</Text>
        <Text style={styles.meta}>{new Date(order.created_at).toLocaleString('sq-AL')}</Text>

        <OrderStatusStepper status={status} />

        {realtimeHint ? <Text style={styles.hint}>{realtimeHint}</Text> : null}
        <Pressable style={styles.refreshInline} onPress={() => void fetchSnapshot({ force: true })}>
          <Text style={styles.refreshInlineText}>Rifresko porosinë</Text>
        </Pressable>

        {status === 'on_the_way' && courierLocation ? (
          <View style={styles.card}>
            <Text style={styles.section}>Lokacioni i korrierit (simulim)</Text>
            <Text style={styles.line}>
              {courierLocation.latitude.toFixed(5)}, {courierLocation.longitude.toFixed(5)}
            </Text>
            <Text style={styles.lineMuted}>
              Përditësuar: {new Date(courierLocation.updated_at).toLocaleTimeString('sq-AL')}
            </Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.section}>Dorëzimi</Text>
          <Text style={styles.line}>{order.customer_name}</Text>
          <Text style={styles.line}>{order.customer_phone}</Text>
          <Text style={styles.line}>{order.delivery_address}</Text>
          {order.delivery_instructions ? (
            <Text style={styles.line}>{order.delivery_instructions}</Text>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.section}>Produktet</Text>
          {items.map(item => (
            <View key={item.id} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {item.product_name} × {item.quantity}
              </Text>
              <Text style={styles.itemPrice}>{formatMoney(item.line_total_cents)}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text>Nëntotali</Text>
            <Text>{formatMoney(order.subtotal_cents)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text>Dërgesa</Text>
            <Text>{formatMoney(order.delivery_fee_cents)}</Text>
          </View>
          <View style={[styles.totalRow, styles.totalStrong]}>
            <Text style={styles.totalLabel}>Totali</Text>
            <Text style={styles.totalLabel}>{formatMoney(order.total_cents)}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  content: { padding: 20 },
  error: { color: '#b91c1c', padding: 20 },
  retry: {
    marginHorizontal: 20,
    backgroundColor: '#EE6C3A',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  retryText: { color: '#fff', fontWeight: '700' },
  refreshInline: { marginBottom: 12 },
  refreshInlineText: { color: '#EE6C3A', fontWeight: '700', fontSize: 14 },
  statusTitle: { fontSize: 22, fontWeight: '800', color: '#111827' },
  meta: { color: '#6B7280', marginBottom: 8 },
  hint: { color: '#92400E', fontSize: 13, marginBottom: 8 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 },
  section: { fontWeight: '800', fontSize: 16, marginBottom: 8, color: '#111827' },
  line: { color: '#374151', marginBottom: 4 },
  lineMuted: { color: '#6B7280', fontSize: 12 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  itemName: { color: '#374151', flex: 1, paddingRight: 8 },
  itemPrice: { fontWeight: '700', color: '#111827' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  totalStrong: { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 10, marginTop: 10 },
  totalLabel: { fontWeight: '800', color: '#111827' },
});