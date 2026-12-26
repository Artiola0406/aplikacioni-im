import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { spacing, typography, useTheme } from '@/theme';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle?: string;
  onPress?: () => void;
  /** Zëvendëson shigjetën, p.sh. me një çelës. */
  trailing?: ReactNode;
  /** Vija ndarëse sipër, për rreshtat pas të parit. */
  divider?: boolean;
  expanded?: boolean;
};

export default function ListRow({ icon, title, subtitle, onPress, trailing, divider = false, expanded }: Props) {
  const theme = useTheme();
  const chevron = expanded === undefined ? 'chevron-forward' : expanded ? 'chevron-up' : 'chevron-down';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessible={Boolean(onPress)}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      style={({ pressed }) => [
        styles.row,
        divider ? [styles.divider, { borderTopColor: theme.border }] : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <Ionicons name={icon} size={22} color={theme.primaryStrong} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: theme.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {trailing ?? (onPress ? <Ionicons name={chevron} size={20} color={theme.textSecondary} /> : null)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  divider: { borderTopWidth: 1 },
  pressed: { opacity: 0.7 },
  text: { flex: 1, gap: spacing.xxs },
  title: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  subtitle: { fontSize: typography.size.small },
});
