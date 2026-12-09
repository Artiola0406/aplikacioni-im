import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { formatMoney } from '@/data/restaurant-config';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderRow } from '@/types';

export default function MyOrdersScreen() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        if (!isAuthenticated) {
          setLoading(false);
          setOrders([]);
          return;
        }
        setLoading(true);
        const { data, error: dbError } = await supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false });

        if (!active) return;
        if (dbError) {
          setError(shpjegoGabiminSupabase(dbError.message));
          setOrders([]);
        } else {
          setError(null);
          setOrders((data ?? []) as OrderRow[]);
        }
        setLoading(false);
      }
      void load();
      return () => {
        active = false;
      };
    }, [isAuthenticated])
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
            <Text style={styles.muted}>Hyr për të parë historinë e porosive.</Text>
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
          <ActivityIndicator size="large" color="#EE6C3A" style={{ marginTop: 24 }} />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <FlatList
            data={orders}
            keyExtractor={item => item.id}
            ListEmptyComponent={<Text style={styles.muted}>Nuk ke porosi ende.</Text>}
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