import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  value: number;
  onDecrease: () => void;
  onIncrease: () => void;
  decreaseDisabled?: boolean;
  increaseDisabled?: boolean;
  /** `sm` për kartelat e ngushta të menysë. */
  size?: 'sm' | 'md';
};

export default function QuantityStepper({
  value,
  onDecrease,
  onIncrease,
  decreaseDisabled = false,
  increaseDisabled = false,
  size = 'md',
}: Props) {
  const theme = useTheme();
  const buttonStyle = size === 'sm' ? styles.buttonSmall : styles.button;

  return (
    <View style={[styles.row, { backgroundColor: theme.primarySurface }]}>
      <Pressable
        onPress={onDecrease}
        disabled={decreaseDisabled}
        hitSlop={{ left: spacing.sm }}
        style={[buttonStyle, decreaseDisabled ? styles.disabled : null]}
        accessibilityRole="button"
        accessibilityLabel="Zvogëlo sasinë"
        accessibilityState={{ disabled: decreaseDisabled }}
      >
        <Ionicons name="remove" size={20} color={theme.text} />
      </Pressable>
      <Text style={[styles.value, { color: theme.text }]} accessibilityLabel={`Sasia ${value}`}>
        {value}
      </Text>
      <Pressable
        onPress={onIncrease}
        disabled={increaseDisabled}
        hitSlop={{ right: spacing.sm }}
        style={[buttonStyle, increaseDisabled ? styles.disabled : null]}
        accessibilityRole="button"
        accessibilityLabel="Rrit sasinë"
        accessibilityState={{ disabled: increaseDisabled }}
      >
        <Ionicons name="add" size={20} color={theme.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.medium },
  button: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  buttonSmall: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  value: {
    minWidth: spacing.lg,
    textAlign: 'center',
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
});
