import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, shadows, spacing, typography, useTheme } from '@/theme';

type Option<T extends string> = {
  value: T;
  label: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
};

type Props<T extends string> = {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

export default function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  const theme = useTheme();

  return (
    <View style={[styles.track, { backgroundColor: theme.surfaceMuted }]} accessibilityRole="radiogroup">
      {options.map(option => {
        const selected = option.value === value;
        const color = selected ? theme.text : theme.textSecondary;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            style={[
              styles.segment,
              selected ? [shadows.small, { backgroundColor: theme.surface }] : null,
            ]}
          >
            {option.icon ? <Ionicons name={option.icon} size={18} color={color} /> : null}
            <Text style={[styles.label, { color }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.medium, padding: spacing.xs, gap: spacing.xs },
  segment: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: { flexShrink: 1, textAlign: 'center', fontSize: typography.size.small, fontWeight: typography.weight.bold },
});
