import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import GjendjaBosh from '@/components/GjendjaBosh';
import GjendjaGabim from '@/components/GjendjaGabim';
import { formatMoney } from '@/config/restaurant';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderRow } from '@/types';

export default function AdminOrdersScreen() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [realtimeHint, setRealtimeHint] = useState<string | null>(null);
  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);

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

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      void loadOrders(true);
      const channel: RealtimeChannel = supabase
        .channel(`admin-orders-list-${Date.now()}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          void loadOrders(false);
        })
        .subscribe(status => {
          if (!focusedRef.current) return;
          if (status === 'SUBSCRIBED') {
            setRealtimeHint(null);
            void loadOrders(false);
          }
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            setRealtimeHint('Përditësimi automatik nuk është i disponueshëm. Rifresko listën manualisht.');
          }
        });

      return () => {
        focusedRef.current = false;
        requestIdRef.current += 1;
        void supabase.removeChannel(channel);
      };
    }, [loadOrders])
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.state}>
          <ActivityIndicator color="#EE6C3A" />
          <Text style={styles.muted}>Po ngarkohen porositë...</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <GjendjaGabim message={error} onRetry={() => void loadOrders(true)} />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={() => void loadOrders(false)}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Pressable onPress={() => void loadOrders(false)} disabled={refreshing}>
                <Text style={styles.refresh}>Rifresko porositë</Text>
              </Pressable>
              {realtimeHint ? <Text style={styles.error}>{realtimeHint}</Text> : null}
            </View>
          }
          ListEmptyComponent={
            <GjendjaBosh
              title="Nuk ka porosi ende."
              description="Porositë e reja do të shfaqen këtu."
            />
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push({ pathname: '/(admin)/order/[id]', params: { id: item.id } })}
            >
              <Text style={styles.name}>{item.customer_name}</Text>
              <Text style={styles.meta}>
                {ORDER_STATUS_LABELS[item.status]} · {formatMoney(item.total_cents)}
              </Text>
              <Text style={styles.date}>{new Date(item.created_at).toLocaleString('sq-AL')}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F4F6' },
  list: { padding: 16 },
  state: { flex: 1, justifyContent: 'center', padding: 20, gap: 12 },
  listHeader: { marginBottom: 12 },
  refresh: { color: '#EE6C3A', fontWeight: '700', paddingVertical: 8 },
  error: { color: '#b91c1c', padding: 16 },
  muted: { textAlign: 'center', color: '#6B7280' },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10 },
  name: { fontWeight: '800', color: '#111827' },
  meta: { color: '#EE6C3A', marginTop: 4, fontWeight: '700' },
  date: { color: '#6B7280', marginTop: 4, fontSize: 12 },
});