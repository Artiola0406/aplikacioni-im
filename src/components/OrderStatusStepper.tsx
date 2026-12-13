import { StyleSheet, Text, View } from 'react-native';

import { getStatusLabel, getStatusSteps } from '@/lib/order-status';
import { ORDER_STATUS_LABELS, type FulfillmentType, type OrderStatus } from '@/types';

type Props = {
  status: OrderStatus;
  fulfillmentType?: FulfillmentType;
};

export default function OrderStatusStepper({ status, fulfillmentType = 'delivery' }: Props) {
  if (status === 'cancelled') {
    return (
      <View style={styles.cancelled}>
        <Text style={styles.cancelledText}>{ORDER_STATUS_LABELS.cancelled}</Text>
      </View>
    );
  }

  const steps = getStatusSteps(fulfillmentType);
  const activeIndex = steps.indexOf(status);
  const currentIndex = activeIndex >= 0 ? activeIndex : 0;

  return (
    <View style={styles.wrap}>
      {steps.map((step, index) => {
        const done = index <= currentIndex;
        const isLast = index === steps.length - 1;
        return (
          <View key={step} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, done && styles.dotDone]} />
              {!isLast ? <View style={[styles.line, index < currentIndex && styles.lineDone]} /> : null}
            </View>
            <Text style={[styles.label, done && styles.labelDone]}>{getStatusLabel(step, fulfillmentType)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
  rail: { width: 28, alignItems: 'center' },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E5E7EB',
    borderWidth: 2,
    borderColor: '#D1D5DB',
  },
  dotDone: { backgroundColor: '#EE6C3A', borderColor: '#EE6C3A' },
  line: { width: 2, flex: 1, minHeight: 20, backgroundColor: '#E5E7EB', marginVertical: 2 },
  lineDone: { backgroundColor: '#EE6C3A' },
  label: { flex: 1, color: '#9CA3AF', fontSize: 14, paddingTop: 0 },
  labelDone: { color: '#111827', fontWeight: '700' },
  cancelled: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  cancelledText: { color: '#b91c1c', fontWeight: '800', textAlign: 'center' },
});