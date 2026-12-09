import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { formatMoney } from '@/data/restaurant-config';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderRow } from '@/types';

export default function AdminOrdersScreen() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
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
    }, [])
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} color="#EE6C3A" />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.muted}>Nuk ka porosi.</Text>}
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
  error: { color: '#b91c1c', padding: 16 },
  muted: { textAlign: 'center', color: '#6B7280', marginTop: 24 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10 },
  name: { fontWeight: '800', color: '#111827' },
  meta: { color: '#EE6C3A', marginTop: 4, fontWeight: '700' },
  date: { color: '#6B7280', marginTop: 4, fontSize: 12 },
});