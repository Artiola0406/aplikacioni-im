import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMoney } from '@/lib/money';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';

type Props = {
  itemCount: number;
  totalCents: number;
  onPress: () => void;
};

export default function FloatingCartBar({ itemCount, totalCents, onPress }: Props) {
  const theme = useTheme();

  return (
    <Pressable onPress={onPress} style={[styles.container, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[styles.countWrap, { backgroundColor: theme.primarySurface }]}>
        <Text style={[styles.count, { color: theme.primary }]}>{itemCount}</Text>
      </View>
      <Text style={[styles.label, { color: theme.text }]}>Shiko shportën</Text>
      <Text style={[styles.total, { color: theme.text }]}>{formatMoney(totalCents)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.large,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    ...shadows.medium,
  },
  countWrap: { borderRadius: radius.round, width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  count: { fontWeight: '800' },
  label: { fontWeight: '700', fontSize: typography.size.body },
  total: { fontWeight: '800', fontSize: typography.size.body },
});
