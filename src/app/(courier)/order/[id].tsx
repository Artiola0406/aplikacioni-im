import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useSesioni } from '@/auth/sesioni';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { formatMoney } from '@/config/restaurant';
import { setDeliveryStatus, upsertCourierLocation } from '@/lib/courier';
import { courierSimulationWaypoints } from '@/lib/courier-simulation';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderItemRow, type OrderRow } from '@/types';

const SIM_INTERVAL_MS = 2500;

type OrderFetchResult = {
  order: OrderRow | null;
  items: OrderItemRow[];
  error: string | null;
};

export default function CourierOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useSesioni();
  const userId = user?.id;
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedOrderId, setLoadedOrderId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [simRunning, setSimRunning] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [lastSentCoords, setLastSentCoords] = useState<string | null>(null);
  const simIndexRef = useRef(0);
  const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simSessionRef = useRef(0);
  const simTickBusyRef = useRef(false);
  const simTickOwnerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);
  const orderIdRef = useRef(id);
  const loadGenRef = useRef(0);
  const isLoading = loading || loadedOrderId !== id;

  useEffect(() => {
    orderIdRef.current = id;
  }, [id]);

  const stopSimulation = useCallback(() => {
    simSessionRef.current += 1;
    if (simTimerRef.current) {
      clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    setSimRunning(false);
  }, []);

  const fetchOrderData = useCallback(async (): Promise<OrderFetchResult> => {
    const [{ data: orderData, error: orderError }, { data: itemsData, error: itemsError }] =
      await Promise.all([
        supabase.from('orders').select('*').eq('id', id).maybeSingle(),
        supabase.from('order_items').select('*').eq('order_id', id),
      ]);

    if (orderError || itemsError || !orderData) {
      return {
        order: null,
        items: [],
        error: shpjegoGabiminSupabase(
          orderError?.message ?? itemsError?.message ?? 'Porosia nuk u ngarkua.'
        ),
      };
    }

    return {
      order: orderData as OrderRow,
      items: (itemsData ?? []) as OrderItemRow[],
      error: null,
    };
  }, [id]);

  const applyOrderResult = useCallback(
    (result: OrderFetchResult, gen: number) => {
      if (!mountedRef.current || gen !== loadGenRef.current) return;
      setOrder(result.order);
      setItems(result.items);
      setLoadError(result.error);
      if (result.order?.status === 'delivered') {
        stopSimulation();
      }
    },
    [stopSimulation]
  );

  const applyOrderFailure = useCallback((err: unknown, gen: number) => {
    if (!mountedRef.current || gen !== loadGenRef.current) return;
    setOrder(null);
    setItems([]);
    setLoadError(
      err instanceof Error
        ? err.message
        : 'Ndodhi një gabim i papritur gjatë ngarkimit të porosisë.'
    );
  }, []);

  const finishOrderLoad = useCallback(
    (gen: number) => {
      if (!mountedRef.current || gen !== loadGenRef.current) return;
      setLoading(false);
      setLoadedOrderId(id);
    },
    [id]
  );

  const loadOrder = useCallback(() => {
    const gen = ++loadGenRef.current;
    setLoading(true);
    setLoadError(null);
    void fetchOrderData()
      .then(result => applyOrderResult(result, gen))
      .catch(error => applyOrderFailure(error, gen))
      .finally(() => finishOrderLoad(gen));
  }, [applyOrderFailure, applyOrderResult, fetchOrderData, finishOrderLoad]);

  useEffect(() => {
    mountedRef.current = true;
    const gen = ++loadGenRef.current;
    void fetchOrderData()
      .then(result => applyOrderResult(result, gen))
      .catch(error => applyOrderFailure(error, gen))
      .finally(() => finishOrderLoad(gen));
    return () => {
      mountedRef.current = false;
      stopSimulation();
    };
  }, [
    applyOrderFailure,
    applyOrderResult,
    fetchOrderData,
    finishOrderLoad,
    stopSimulation,
  ]);

  const runSimulationTick = useCallback(
    async (session: number) => {
      if (session !== simSessionRef.current || !mountedRef.current) return;
      if (simTickBusyRef.current) return;

      const orderId = orderIdRef.current;
      if (!userId || !orderId) return;

      simTickBusyRef.current = true;
      simTickOwnerRef.current = session;
      try {
        const waypoints = courierSimulationWaypoints();
        const idx = simIndexRef.current;
        if (idx >= waypoints.length) {
          if (session === simSessionRef.current && mountedRef.current) {
            stopSimulation();
          }
          return;
        }
        const point = waypoints[idx];
        simIndexRef.current = idx + 1;

        const result = await upsertCourierLocation({
          orderId,
          courierId: userId,
          latitude: point.latitude,
          longitude: point.longitude,
        });

        if (session !== simSessionRef.current || !mountedRef.current) return;

        if (!result.ok) {
          setSimError(result.error);
          stopSimulation();
          return;
        }
        setSimError(null);
        setLastSentCoords(`${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`);
      } catch (err) {
        if (session !== simSessionRef.current || !mountedRef.current) return;
        setSimError(
          err instanceof Error ? err.message : 'Gabim gjatë dërgimit të koordinatave.'
        );
        stopSimulation();
      } finally {
        if (simTickOwnerRef.current === session) {
          simTickBusyRef.current = false;
          simTickOwnerRef.current = null;
        }
      }
    },
    [stopSimulation, userId]
  );

  const resumeSimulationIfEligible = useCallback(() => {
    if (!mountedRef.current || !userId || !order) return;
    if (order.status !== 'on_the_way' || order.courier_id !== userId) return;
    if (simTimerRef.current) return;
    const session = simSessionRef.current;
    setSimRunning(true);
    void runSimulationTick(session);
    simTimerRef.current = setInterval(() => {
      void runSimulationTick(session);
    }, SIM_INTERVAL_MS);
  }, [order, runSimulationTick, userId]);

  const startSimulation = useCallback(() => {
    stopSimulation();
    const session = simSessionRef.current;
    simIndexRef.current = 0;
    setSimError(null);
    setLastSentCoords(null);
    setSimRunning(true);
    void runSimulationTick(session);
    simTimerRef.current = setInterval(() => {
      void runSimulationTick(session);
    }, SIM_INTERVAL_MS);
  }, [runSimulationTick, stopSimulation]);

  const handleStartDelivery = async () => {
    if (!order) return;
    setBusy(true);
    try {
      const result = await setDeliveryStatus(order.id, 'on_the_way');
      if (!result.ok) {
        Alert.alert('Gabim', result.error);
        return;
      }
      await loadOrder();
      startSimulation();
    } catch (err) {
      Alert.alert(
        'Gabim',
        err instanceof Error ? err.message : 'Ndodhi një gabim gjatë nisjes së dërgesës.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleMarkDelivered = async () => {
    if (!order) return;
    setBusy(true);
    try {
      const result = await setDeliveryStatus(order.id, 'delivered');
      if (!result.ok) {
        Alert.alert('Gabim', result.error);
        if (!simTimerRef.current) {
          resumeSimulationIfEligible();
        }
        return;
      }
      stopSimulation();
      await loadOrder();
      Alert.alert('Sukses', 'Porosia u shënua si e dorëzuar.');
    } catch (err) {
      Alert.alert(
        'Gabim',
        err instanceof Error ? err.message : 'Ndodhi një gabim gjatë shënimit të dorëzimit.'
      );
      if (!simTimerRef.current) {
        resumeSimulationIfEligible();
      }
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return <ActivityIndicator style={{ marginTop: 40 }} color="#EE6C3A" />;
  }

  if (loadError || !order) {
    return (
      <View style={styles.errorWrap}>
        <Text style={styles.errorText}>{loadError ?? 'Porosia nuk u gjet.'}</Text>
        <Pressable style={styles.retryBtn} onPress={loadOrder}>
          <Text style={styles.retryText}>Provo përsëri</Text>
        </Pressable>
      </View>
    );
  }

  const status = order.status;
  const canStart = status === 'ready_for_delivery' && order.courier_id === user?.id;
  const canDeliver = status === 'on_the_way' && order.courier_id === user?.id;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.status}>{ORDER_STATUS_LABELS[status] ?? status}</Text>

      <Text style={styles.section}>Klienti (pas marrjes)</Text>
      <Text style={styles.line}>{order.customer_name}</Text>
      <Text style={styles.line}>{order.customer_phone}</Text>
      <Text style={styles.line}>{order.delivery_address}</Text>
      {order.delivery_instructions ? (
        <Text style={styles.line}>{order.delivery_instructions}</Text>
      ) : null}

      <Text style={styles.section}>Artikujt</Text>
      {items.map(item => (
        <View key={item.id} style={styles.itemRow}>
          <Text>
            {item.product_name} × {item.quantity}
          </Text>
          <Text>{formatMoney(item.line_total_cents)}</Text>
        </View>
      ))}
      <Text style={styles.total}>Totali: {formatMoney(order.total_cents)}</Text>

      {canStart ? (
        <Pressable
          style={[styles.primaryBtn, busy && styles.disabled]}
          disabled={busy}
          onPress={() => void handleStartDelivery()}
        >
          <Text style={styles.primaryText}>Nis dërgesën</Text>
        </Pressable>
      ) : null}

      {canDeliver ? (
        <>
          <View style={styles.simBox}>
            <Text style={styles.simTitle}>Simulimi i lokacionit</Text>
            {simRunning ? (
              <Text style={styles.simOk}>Aktiv — koordinatat po dërgohen në Supabase.</Text>
            ) : simError ? (
              <Text style={styles.simFail}>Ndaluar — {simError}</Text>
            ) : (
              <Text style={styles.simNote}>Gati — nis pas butonit të dërgesës.</Text>
            )}
            {lastSentCoords ? (
              <Text style={styles.simCoords}>Pika e fundit e dërguar: {lastSentCoords}</Text>
            ) : null}
          </View>
          <Pressable
            style={[styles.successBtn, busy && styles.disabled]}
            disabled={busy}
            onPress={() => void handleMarkDelivered()}
          >
            <Text style={styles.primaryText}>Shëno dorëzuar</Text>
          </Pressable>
        </>
      ) : null}

      {status === 'delivered' ? (
        <Text style={styles.done}>Kjo porosi është përfunduar.</Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  errorWrap: { flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center' },
  errorText: { color: '#b91c1c', textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: '#EE6C3A', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12 },
  retryText: { color: '#fff', fontWeight: '800' },
  status: { fontSize: 22, fontWeight: '800', marginBottom: 12 },
  section: { marginTop: 16, marginBottom: 8, fontWeight: '800', color: '#111827' },
  line: { color: '#374151', marginBottom: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  total: { marginTop: 10, fontWeight: '800' },
  primaryBtn: {
    marginTop: 20,
    backgroundColor: '#EE6C3A',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  successBtn: {
    marginTop: 12,
    backgroundColor: '#15803d',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  primaryText: { color: '#fff', fontWeight: '800' },
  simBox: {
    marginTop: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  simTitle: { fontWeight: '800', color: '#111827', marginBottom: 6 },
  simNote: { color: '#6B7280', fontSize: 13 },
  simOk: { color: '#15803d', fontSize: 13, fontWeight: '600' },
  simFail: { color: '#b91c1c', fontSize: 13 },
  simCoords: { marginTop: 6, color: '#374151', fontSize: 12 },
  done: { marginTop: 16, color: '#15803d', fontWeight: '700' },
  disabled: { opacity: 0.6 },
});