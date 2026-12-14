import { StyleSheet, Text, View } from 'react-native';

import { getStatusLabel, getStatusSteps } from '@/lib/order-status';
import type { FulfillmentType, OrderStatus } from '@/types';
import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  status: OrderStatus;
  fulfillmentType?: FulfillmentType;
};

export default function OrderStatusStepper({ status, fulfillmentType = 'delivery' }: Props) {
  const theme = useTheme();

  if (status === 'cancelled') {
    return (
      <View style={[styles.cancelled, { backgroundColor: theme.errorSurface }]}>
        <Text style={[styles.cancelledText, { color: theme.error }]}>
          {getStatusLabel(status, fulfillmentType)}
        </Text>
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
              <View style={[styles.dot, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }, done && { backgroundColor: theme.primary, borderColor: theme.primary}]} />
              {!isLast ? <View style={[styles.line, { backgroundColor: theme.border }, index < currentIndex && { backgroundColor: theme.primary }]} /> : null}
            </View>
            <Text style={[styles.label, { color: done ? theme.text : theme.textSecondary }, done && styles.labelDone]}>{getStatusLabel(step, fulfillmentType)}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.xs },
  rail: { width: 28, alignItems: 'center' },
  dot: {
    width: 12,
    height: 12,
    borderRadius: radius.round,
    borderWidth: 2,
  },
  line: { width: 2, flex: 1, minHeight: 20, marginVertical: spacing.xxs },
  label: { flex: 1, fontSize: typography.size.small, paddingTop: 0 },
  labelDone: { fontWeight: '700' },
  cancelled: {
    borderRadius: radius.medium,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  cancelledText: { fontWeight: '800', textAlign: 'center' },
});