import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
  icon?: IconName;
  trailingIcon?: IconName;
  onTrailingIconPress?: () => void;
  trailingAccessibilityLabel?: string;
  inputStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export default function Input({
  label,
  error,
  icon,
  trailingIcon,
  onTrailingIconPress,
  trailingAccessibilityLabel,
  inputStyle,
  containerStyle,
  onFocus,
  onBlur,
  ...inputProps
}: Props) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.error : focused ? theme.primaryStrong : theme.border,
          },
        ]}
      >
        {icon ? <Ionicons name={icon} size={20} color={theme.textSecondary} /> : null}
        <View style={styles.field}>
          <Text style={[styles.label, { color: error ? theme.error : theme.textSecondary }]}>{label}</Text>
          <TextInput
            accessibilityLabel={label}
            placeholderTextColor={theme.textSecondary}
            onFocus={event => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={event => {
              setFocused(false);
              onBlur?.(event);
            }}
            {...inputProps}
            style={[styles.input, { color: theme.text }, inputStyle]}
          />
        </View>
        {trailingIcon ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={trailingAccessibilityLabel}
            onPress={onTrailingIconPress}
            hitSlop={8}
          >
            <Ionicons name={trailingIcon} size={20} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={[styles.error, { color: theme.error }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  field: { flex: 1 },
  label: { fontSize: typography.size.caption, fontWeight: typography.weight.semibold },
  inputContainer: {
    minHeight: 56,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: { minHeight: 28, paddingVertical: spacing.xxs, paddingHorizontal: 0, fontSize: typography.size.body },
  error: { fontSize: typography.size.caption },
});
