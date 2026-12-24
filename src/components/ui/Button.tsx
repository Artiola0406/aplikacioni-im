import { useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, type GestureResponderEvent, type PressableProps, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'outlineDanger';
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

/** Prekja e dytë brenda kësaj kohe injorohet, që veprimi të mos nisë dy herë. */
const PREKJA_E_DYFISHTE_MS = 500;

export default function Button({
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  onPress,
  ...pressableProps
}: Props) {
  const theme = useTheme();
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
      ? theme.primary
      : variant === 'danger'
        ? theme.accent
        : variant === 'outlineDanger'
          ? theme.surface
          : theme.surfaceMuted;
  const color =
    variant === 'secondary'
      ? theme.primary
      : variant === 'outlineDanger'
        ? theme.accent
        : theme.onPrimary;
  const borderWidth = variant === 'outlineDanger' ? StyleSheet.hairlineWidth * 2 : 0;
  const borderColor = variant === 'outlineDanger' ? theme.accent : 'transparent';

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
        {
          backgroundColor,
          borderWidth,
          borderColor,
          opacity: resolveOpacity(pressed),
        },
        style,
      ]}
      {...pressableProps}
      onPress={handlePress}
    >
      {loading ? <ActivityIndicator color={color} /> : null}
      <Text style={[styles.label, { color }, loading ? styles.labelWithSpinner : null, textStyle]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
  },
  label: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
  labelWithSpinner: {
    marginLeft: spacing.xs,
  },
});
