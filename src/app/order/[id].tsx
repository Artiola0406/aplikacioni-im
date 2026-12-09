import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { formatMoney } from '@/data/restaurant-config';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderItemRow, type OrderRow } from '@/types';

export default function CustomerOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const [{ data: orderData, error: orderError }, { data: itemsData, error: itemsError }] =
        await Promise.all([
          supabase.from('orders').select('*').eq('id', id).maybeSingle(),
          supabase.from('order_items').select('*').eq('order_id', id),
        ]);

      if (orderError || itemsError) {
        setError(shpjegoGabiminSupabase(orderError?.message ?? itemsError?.message ?? 'Gabim'));
      } else if (!orderData) {
        setError('Porosia nuk u gjet.');
      } else {
        setOrder(orderData as OrderRow);
        setItems((itemsData ?? []) as OrderItemRow[]);
      }
      setLoading(false);
    }
    void load();
  }, [id]);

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
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ title: 'Detajet e porosisë', headerShown: true }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.status}>{ORDER_STATUS_LABELS[order.status]}</Text>
        <Text style={styles.meta}>{new Date(order.created_at).toLocaleString('sq-AL')}</Text>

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
  status: { fontSize: 22, fontWeight: '800', color: '#111827' },
  meta: { color: '#6B7280', marginBottom: 16 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 },
  section: { fontWeight: '800', fontSize: 16, marginBottom: 8, color: '#111827' },
  line: { color: '#374151', marginBottom: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  itemName: { color: '#374151', flex: 1, paddingRight: 8 },
  itemPrice: { fontWeight: '700', color: '#111827' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  totalStrong: { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 10, marginTop: 10 },
  totalLabel: { fontWeight: '800', color: '#111827' },
});