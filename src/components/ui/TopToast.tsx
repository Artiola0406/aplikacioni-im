import { useEffect, useMemo, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '@/hooks/useReduceMotion';
import { radius, spacing, typography, useTheme } from '@/theme';

const AUTO_DISMISS_MS = 5_000;

export type TopToastProps = {
  title: string;
  message: string;
  footer?: ReactNode;
  onPress?: () => void;
  onDismiss: () => void;
  visible: boolean;
};

export function TopToast({
  title,
  message,
  footer,
  onPress,
  onDismiss,
  visible,
}: TopToastProps) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const insets = useSafeAreaInsets();
  const opacity = useMemo(() => new Animated.Value(0), []);
  const translateY = useMemo(() => new Animated.Value(-12), []);

  useEffect(() => {
    if (!visible) return;

    opacity.setValue(0);
    translateY.setValue(reduceMotion ? 0 : -12);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: reduceMotion ? 0 : 220, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: reduceMotion ? 0 : 220, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: reduceMotion ? 0 : 180, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: reduceMotion ? 0 : -12, duration: reduceMotion ? 0 : 180, useNativeDriver: true }),
      ]).start(() => onDismiss());
    }, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [visible, message, title, opacity, translateY, onDismiss, reduceMotion]);

  if (!visible) return null;

  return (
    <View style={styles.host} pointerEvents="box-none">
      <Animated.View
        style={[
          styles.toastWrap,
          {
            top: insets.top + spacing.xs,
            opacity,
            transform: [{ translateY }],
          },
        ]}
        pointerEvents="box-none"
      >
        <Pressable
          onPress={onPress}
          style={[
            styles.toast,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              shadowColor: theme.text,
            },
          ]}
          accessibilityRole="button"
        >
          <Text style={[styles.toastTitle, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.toastMessage, { color: theme.textSecondary }]}>{message}</Text>
          {footer}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9998,
    elevation: 9998,
  },
  toastWrap: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
  },
  toast: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.medium,
    padding: spacing.md,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  toastTitle: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.xxs,
  },
  toastMessage: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.semibold,
  },
});