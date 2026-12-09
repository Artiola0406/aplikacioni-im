import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { formatMoney } from '@/data/restaurant-config';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderItemRow, type OrderRow, type OrderStatus } from '@/types';

const ADMIN_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'delivered', 'cancelled'];

export default function AdminOrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [items, setItems] = useState<OrderItemRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const [{ data: orderData, error: orderError }, { data: itemsData, error: itemsError }] =
        await Promise.all([
          supabase.from('orders').select('*').eq('id', id).maybeSingle(),
          supabase.from('order_items').select('*').eq('order_id', id),
        ]);
      if (orderError || itemsError || !orderData) {
        Alert.alert('Gabim', shpjegoGabiminSupabase(orderError?.message ?? itemsError?.message ?? ''));
      } else {
        setOrder(orderData as OrderRow);
        setItems((itemsData ?? []) as OrderItemRow[]);
      }
      setLoading(false);
    }
    void load();
  }, [id]);

  const updateStatus = async (status: OrderStatus) => {
    if (!order) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', order.id)
      .select()
      .single();
    setSaving(false);
    if (error) {
      Alert.alert('Gabim', shpjegoGabiminSupabase(error.message));
      return;
    }
    setOrder(data as OrderRow);
    Alert.alert('U ruajt', `Statusi: ${ORDER_STATUS_LABELS[status]}`);
  };

  if (loading || !order) {
    return <ActivityIndicator style={{ marginTop: 40 }} color="#EE6C3A" />;
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.status}>{ORDER_STATUS_LABELS[order.status]}</Text>
      <Text style={styles.section}>Klienti</Text>
      <Text style={styles.line}>{order.customer_name}</Text>
      <Text style={styles.line}>{order.customer_phone}</Text>
      <Text style={styles.line}>{order.delivery_address}</Text>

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

      <Text style={styles.section}>Ndrysho statusin</Text>
      {ADMIN_STATUSES.map(status => (
        <Pressable
          key={status}
          disabled={saving || order.status === status}
          style={[styles.statusBtn, order.status === status && styles.statusBtnActive]}
          onPress={() => void updateStatus(status)}
        >
          <Text style={styles.statusBtnText}>{ORDER_STATUS_LABELS[status]}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 32 },
  status: { fontSize: 22, fontWeight: '800', marginBottom: 12 },
  section: { marginTop: 16, marginBottom: 8, fontWeight: '800', color: '#111827' },
  line: { color: '#374151', marginBottom: 4 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  total: { marginTop: 10, fontWeight: '800' },
  statusBtn: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  statusBtnActive: { borderColor: '#EE6C3A', backgroundColor: '#FFF7F3' },
  statusBtnText: { fontWeight: '700', color: '#111827' },
});