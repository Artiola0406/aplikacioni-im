import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import GjendjaBosh from '@/components/GjendjaBosh';
import GjendjaGabim from '@/components/GjendjaGabim';
import { formatMoney } from '@/config/restaurant';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderRow } from '@/types';

export default function MyOrdersScreen() {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [realtimeHint, setRealtimeHint] = useState<string | null>(null);
  const focusedRef = useRef(false);
  const requestIdRef = useRef(0);
  const userId = user?.id ?? null;

  const loadOrders = useCallback(async (showLoading: boolean) => {
    if (!focusedRef.current) return;
    if (!userId) {
      setOrders([]);
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    if (showLoading) setLoading(true);
    else setRefreshing(true);

    try {
      const { data, error: dbError } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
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
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      focusedRef.current = true;
      if (!isAuthenticated || !userId) {
        setOrders([]);
        setLoading(false);
        return () => {
          focusedRef.current = false;
        };
      }

      setRealtimeHint(null);
      void loadOrders(true);
      const channel: RealtimeChannel = supabase
        .channel(`customer-orders-list-${userId}-${Date.now()}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders', filter: `user_id=eq.${userId}` },
          () => {
            void loadOrders(false);
          }
        )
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
    }, [isAuthenticated, loadOrders, userId])
  );

  if (authLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#EE6C3A" />
        </View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text style={styles.title}>Porositë e mia</Text>
          <View style={styles.card}>
            <Text style={styles.muted}>Hyr për të parë porositë e tua.</Text>
            <Pressable style={styles.button} onPress={() => router.push('/login')}>
              <Text style={styles.buttonText}>Hyr</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Porositë e mia</Text>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#EE6C3A" />
            <Text style={styles.muted}>Po ngarkohen porositë...</Text>
          </View>
        ) : error ? (
          <GjendjaGabim message={error} onRetry={() => void loadOrders(true)} />
        ) : (
          <FlatList
            data={orders}
            keyExtractor={item => item.id}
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
                title="Nuk ke porosi ende."
                description="Porositë e tua do të shfaqen këtu."
              />
            }
            renderItem={({ item }) => (
              <Pressable
                style={styles.orderCard}
                onPress={() => router.push({ pathname: '/order/[id]', params: { id: item.id } })}
              >
                <View style={styles.row}>
                  <Text style={styles.orderId}>#{item.id.slice(0, 8).toUpperCase()}</Text>
                  <Text style={styles.status}>{ORDER_STATUS_LABELS[item.status]}</Text>
                </View>
                <Text style={styles.muted}>{new Date(item.created_at).toLocaleString('sq-AL')}</Text>
                <Text style={styles.total}>{formatMoney(item.total_cents)}</Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  container: { flex: 1, padding: 20, paddingBottom: 110 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listHeader: { marginBottom: 12 },
  refresh: { color: '#EE6C3A', fontWeight: '700', paddingVertical: 8 },
  title: { fontSize: 28, fontWeight: '800', color: '#111827', marginBottom: 16 },
  card: { backgroundColor: '#fff', borderRadius: 18, padding: 20, gap: 12 },
  muted: { color: '#6B7280' },
  button: { backgroundColor: '#111827', borderRadius: 12, padding: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  error: { color: '#b91c1c', marginTop: 12 },
  orderCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  orderId: { fontWeight: '800', color: '#111827' },
  status: { color: '#EE6C3A', fontWeight: '700' },
  total: { marginTop: 8, fontSize: 18, fontWeight: '800', color: '#111827' },
});