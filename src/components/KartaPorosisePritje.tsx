import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { formatEuro } from '@/lib';
import { formatOrderCode, formatOrderDate, getFulfillmentLabel } from '@/lib/order-status';
import { spacing, typography, useTheme } from '@/theme';
import type { OrderRow } from '@/types';

type Props = {
  order: OrderRow;
  /** Id e porosisë që po kalon në përgatitje, ose null. */
  startingId: string | null;
  offline: boolean;
  onStart: (orderId: string) => void;
};

export default function KartaPorosisePritje({ order, startingId, offline, onStart }: Props) {
  const theme = useTheme();

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <Text style={[styles.orderCode, { color: theme.text }]}>
          {formatOrderCode(order.id)} · {order.customer_name}
        </Text>
        <Text style={[styles.total, { color: theme.text }]}>{formatEuro(order.total_cents)}</Text>
      </View>
      <Text style={[styles.meta, { color: theme.textSecondary }]}>
        {getFulfillmentLabel(order.fulfillment_type ?? 'delivery')} · {formatOrderDate(order.created_at)}
      </Text>
      <View style={styles.actions}>
        <Button
          title="Detajet"
          variant="ghost"
          style={styles.action}
          onPress={() => router.push({ pathname: '/(admin)/order/[id]', params: { id: order.id } })}
        />
        <Button
          title="Fillo përgatitjen"
          style={styles.action}
          loading={startingId === order.id}
          disabled={offline || (startingId !== null && startingId !== order.id)}
          onPress={() => onStart(order.id)}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  orderCode: { flex: 1, fontWeight: typography.weight.extraBold, fontSize: typography.size.body },
  total: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
  meta: { fontSize: typography.size.small },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
