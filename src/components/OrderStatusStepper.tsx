import { StyleSheet, Text, View } from 'react-native';

import { ProgressSteps } from '@/components/ui';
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

  return (
    <View style={styles.wrap}>
      <ProgressSteps
        steps={steps.map(step => getStatusLabel(step, fulfillmentType))}
        currentIndex={Math.max(0, steps.indexOf(status))}
        showLabels
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  cancelled: {
    borderRadius: radius.medium,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  cancelledText: { fontWeight: typography.weight.extraBold, textAlign: 'center' },
});
