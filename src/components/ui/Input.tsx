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
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.error : focused ? theme.primary : theme.border,
          },
        ]}
      >
        {icon ? <Ionicons name={icon} size={20} color={theme.textSecondary} /> : null}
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
  label: { fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  inputContainer: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: { flex: 1, minHeight: 48, paddingVertical: spacing.sm, fontSize: typography.size.body },
  error: { fontSize: typography.size.caption },
});
