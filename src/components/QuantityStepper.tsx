import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
};

export default function QuantityStepper({ value, onDecrement, onIncrement }: Props) {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.surfaceMuted }]}>
      <Pressable onPress={onDecrement} style={styles.button} accessibilityRole="button" accessibilityLabel="Zvogëlo sasinë">
        <Text style={[styles.buttonText, { color: theme.text }]}>−</Text>
      </Pressable>
      <Text style={[styles.value, { color: theme.text }]}>{value}</Text>
      <Pressable onPress={onIncrement} style={styles.button} accessibilityRole="button" accessibilityLabel="Rrit sasinë">
        <Text style={[styles.buttonText, { color: theme.text }]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.round,
    paddingHorizontal: spacing.sm,
  },
  button: {
    width: 30,
    height: 30,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 22, fontWeight: '700' },
  value: { minWidth: 28, textAlign: 'center', fontSize: typography.size.body, fontWeight: '700' },
});
