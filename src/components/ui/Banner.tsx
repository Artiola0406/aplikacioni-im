import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  message: string;
  title?: string;
  variant?: 'info' | 'warning' | 'error' | 'offline';
  actionLabel?: string;
  onAction?: () => void;
};

export default function Banner({ message, title, variant = 'info', actionLabel, onAction }: Props) {
  const theme = useTheme();
  const tone = {
    info: { color: theme.primaryStrong, background: theme.surfaceMuted, icon: 'information-circle-outline' },
    warning: { color: theme.warning, background: theme.warningSurface, icon: 'warning-outline' },
    error: { color: theme.error, background: theme.errorSurface, icon: 'alert-circle-outline' },
    offline: { color: theme.warning, background: theme.warningSurface, icon: 'cloud-offline-outline' },
  } as const;
  const selected = tone[variant];

  return (
    <View style={[styles.banner, { backgroundColor: selected.background }]}>
      <Ionicons name={selected.icon} size={22} color={selected.color} />
      <View style={styles.content}>
        {title ? <Text style={[styles.title, { color: theme.text }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: theme.text }]}>{message}</Text>
        {actionLabel && onAction ? (
          <Pressable accessibilityRole="button" onPress={onAction} style={styles.action}>
            <Text style={[styles.actionText, { color: theme.text }]}>{actionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderRadius: radius.medium, padding: spacing.md },
  content: { flex: 1, gap: spacing.xxs },
  title: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  message: { fontSize: typography.size.small },
  action: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  actionText: { fontSize: typography.size.small, fontWeight: typography.weight.bold, textDecorationLine: 'underline' },
});
