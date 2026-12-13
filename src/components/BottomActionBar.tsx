import { StyleSheet, Text, View } from 'react-native';

import Button from '@/components/ui/Button';
import { formatMoney } from '@/lib/money';
import { spacing, typography, useTheme } from '@/theme';

type Props = {
  totalCents: number;
  label: string;
  onPress: () => void;
};

export default function BottomActionBar({ totalCents, label, onPress }: Props) {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
      <Text style={[styles.total, { color: theme.text }]}>{formatMoney(totalCents)}</Text>
      <Button title={label} onPress={onPress} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  total: { fontSize: typography.size.subtitle, fontWeight: '800' },
  button: { minHeight: 42, paddingVertical: spacing.xs },
});
