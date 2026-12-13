import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { radius, spacing, useAppTheme } from '@/theme';

type Props = TextInputProps & {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  error?: string;
  rightIcon?: ComponentProps<typeof Ionicons>['name'];
  onRightPress?: () => void;
  rightAccessibilityLabel?: string;
};

export default function Input({
  label,
  icon,
  error,
  rightIcon,
  onRightPress,
  rightAccessibilityLabel,
  ...inputProps
}: Props) {
  const theme = useAppTheme();

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.danger : theme.border,
          },
        ]}
      >
        <Ionicons name={icon} size={20} color={theme.textSecondary} />
        <TextInput
          placeholderTextColor={theme.textMuted}
          {...inputProps}
          style={[styles.input, { color: theme.text }]}
        />
        {rightIcon && onRightPress ? (
          <Pressable
            onPress={onRightPress}
            accessibilityRole="button"
            accessibilityLabel={rightAccessibilityLabel}
            hitSlop={spacing.sm}
            style={styles.rightAction}
          >
            <Ionicons name={rightIcon} size={20} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.lg },
  label: { fontSize: 15, fontWeight: '600', marginBottom: spacing.sm },
  inputWrap: {
    minHeight: spacing.xxl * 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  input: { flex: 1, fontSize: 16, paddingVertical: spacing.md },
  rightAction: { padding: spacing.xs },
  error: { fontSize: 13, marginTop: spacing.xs },
});
