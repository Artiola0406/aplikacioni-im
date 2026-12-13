import { StyleSheet, Text, View } from 'react-native';

import { ORDER_STATUS_LABELS, ORDER_TRACKING_STEPS, type OrderStatus } from '@/types';
import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  status: OrderStatus;
};

export default function OrderStatusStepper({ status }: Props) {
  const theme = useTheme();

  if (status === 'cancelled') {
    return (
      <View style={[styles.cancelled, { backgroundColor: theme.errorSurface }]}>
        <Text style={[styles.cancelledText, { color: theme.error }]}>{ORDER_STATUS_LABELS.cancelled}</Text>
      </View>
    );
  }

  const activeIndex = ORDER_TRACKING_STEPS.indexOf(status);
  const currentIndex = activeIndex >= 0 ? activeIndex : 0;

  return (
    <View style={styles.wrap}>
      {ORDER_TRACKING_STEPS.map((step, index) => {
        const done = index <= currentIndex;
        const isLast = index === ORDER_TRACKING_STEPS.length - 1;
        return (
          <View key={step} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }, done && { backgroundColor: theme.primary, borderColor: theme.primary}]} />
              {!isLast ? <View style={[styles.line, { backgroundColor: theme.border }, index < currentIndex && { backgroundColor: theme.primary }]} /> : null}
            </View>
            <Text style={[styles.label, { color: done ? theme.text : theme.textSecondary }, done && styles.labelDone]}>{ORDER_STATUS_LABELS[step]}</Text>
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