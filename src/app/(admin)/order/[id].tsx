import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { formatMoney } from '@/config/restaurant';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_LABELS, type OrderItemRow, type OrderRow, type OrderStatus } from '@/types';

const COURIER_MANAGED_STATUSES: OrderStatus[] = ['on_the_way', 'delivered'];

const ADMIN_FORWARD: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: 'confirmed',
  confirmed: 'preparing',
  preparing: 'ready_for_delivery',
};

const CANCELLABLE_STATUSES: OrderStatus[] = ['pending', 'confirmed', 'preparing', 'ready_for_delivery'];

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

    if (COURIER_MANAGED_STATUSES.includes(status)) {
      Alert.alert('Nuk lejohet', 'Këto statuse i menaxhon korrieri.');
      return;
    }

    if (order.status === 'cancelled' && status !== 'cancelled') {
      Alert.alert('Nuk lejohet', 'Porosia e anuluar nuk mund të rikthehet në rrjedhë aktive.');
      return;
    }

    const forward = ADMIN_FORWARD[order.status];
    if (status === 'cancelled') {
      if (!CANCELLABLE_STATUSES.includes(order.status)) {
        Alert.alert('Nuk lejohet', 'Kjo porosi nuk mund të anulohet nga ky status.');
        return;
      }
    } else if (forward !== status) {
      Alert.alert(
        'Nuk lejohet',
        `Nga "${ORDER_STATUS_LABELS[order.status]}" mund të kalosh vetëm në "${ORDER_STATUS_LABELS[forward ?? order.status]}".`
      );
      return;
    }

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

  const current = order.status;
  const nextStatus = ADMIN_FORWARD[current];
  const canCancel = CANCELLABLE_STATUSES.includes(current);
  const courierPhase = COURIER_MANAGED_STATUSES.includes(current);
  const isTerminal = current === 'cancelled' || current === 'delivered';

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.status}>{ORDER_STATUS_LABELS[current]}</Text>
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
      {courierPhase ? (
        <Text style={styles.muted}>
          Korrieri menaxhon dërgesën nga këtu — administratori nuk ndryshon{' '}
          {ORDER_STATUS_LABELS.on_the_way} / {ORDER_STATUS_LABELS.delivered}.
        </Text>
      ) : isTerminal ? (
        <Text style={styles.muted}>Ky status është përfundimtar — nuk ka veprime të mëtejshme.</Text>
      ) : (
        <>
          {nextStatus ? (
            <Pressable
              disabled={saving}
              style={styles.statusBtn}
              onPress={() => void updateStatus(nextStatus)}
            >
              <Text style={styles.statusBtnText}>
                Kalon në: {ORDER_STATUS_LABELS[nextStatus]}
              </Text>
            </Pressable>
          ) : null}
          {canCancel ? (
            <Pressable
              disabled={saving}
              style={[styles.statusBtn, styles.cancelBtn]}
              onPress={() => void updateStatus('cancelled')}
            >
              <Text style={[styles.statusBtnText, styles.cancelText]}>
                {ORDER_STATUS_LABELS.cancelled}
              </Text>
            </Pressable>
          ) : null}
        </>
      )}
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
  cancelBtn: { borderColor: '#FECACA', backgroundColor: '#FEF2F2' },
  statusBtnText: { fontWeight: '700', color: '#111827' },
  cancelText: { color: '#b91c1c' },
  muted: { color: '#6B7280', fontSize: 14, lineHeight: 20, marginBottom: 8 },
});