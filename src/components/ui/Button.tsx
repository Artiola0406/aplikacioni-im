import { Ionicons } from '@expo/vector-icons';
import { useRef, type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type GestureResponderEvent, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { useReduceMotion } from '@/hooks/useReduceMotion';
import { radius, spacing, typography, useTheme } from '@/theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outlineDanger';
  size?: 'md' | 'sm';
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

/** Prekja e dytë brenda kësaj kohe injorohet, që veprimi të mos nisë dy herë. */
const PREKJA_E_DYFISHTE_MS = 500;

export default function Button({
  title,
  icon,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  onPress,
  ...pressableProps
}: Props) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const lastPressRef = useRef(0);

  const handlePress = (event: GestureResponderEvent) => {
    const now = Date.now();
    if (now - lastPressRef.current < PREKJA_E_DYFISHTE_MS) return;
    lastPressRef.current = now;
    onPress?.(event);
  };

  const isDisabled = disabled || loading;
  const isSolid = variant === 'primary' || variant === 'danger';
  const backgroundColor =
    variant === 'primary'
      ? theme.primaryStrong
      : variant === 'danger'
        ? theme.accent
        : variant === 'outlineDanger'
          ? theme.surface
          : variant === 'ghost'
            ? 'transparent'
            : theme.primarySurface;
  const color =
    variant === 'primary'
      ? theme.onPrimaryStrong
      : variant === 'danger'
        ? theme.onPrimary
        : variant === 'secondary'
          ? theme.primaryStrong
          : variant === 'ghost'
            ? theme.text
            : theme.error;
  const borderWidth = variant === 'outlineDanger' || variant === 'ghost' ? 1 : 0;
  const borderColor =
    variant === 'outlineDanger' ? theme.error : variant === 'ghost' ? theme.border : 'transparent';

  const resolveOpacity = (pressed: boolean) => {
    if (disabled && !loading) return isSolid ? 0.45 : 0.55;
    if (loading && isSolid) return 1;
    if (loading) return 0.85;
    if (pressed && !isDisabled) return 0.88;
    return 1;
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        size === 'sm' ? styles.small : null,
        {
          backgroundColor,
          borderWidth,
          borderColor,
          opacity: resolveOpacity(pressed),
        },
        pressed && !isDisabled && !reduceMotion ? styles.pressed : null,
        style,
      ]}
      {...pressableProps}
      onPress={handlePress}
    >
      {loading ? <ActivityIndicator color={color} /> : null}
      {icon && !loading ? <Ionicons name={icon} size={20} color={color} /> : null}
      <Text style={[styles.label, { color }, loading ? styles.labelWithSpinner : null, textStyle]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  small: { minHeight: 44 },
  pressed: { transform: [{ scale: 0.98 }] },
  label: {
    textAlign: 'center',
    flexShrink: 1,
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
  labelWithSpinner: {
    marginLeft: spacing.xs,
  },
});
