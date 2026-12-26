import { StyleSheet, Text, View, type ViewProps } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type Props = ViewProps & {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'primary';
};

export default function Badge({ label, tone = 'neutral', style, ...props }: Props) {
  const theme = useTheme();
  const toneColors = {
    neutral: { background: theme.surfaceMuted, text: theme.textSecondary },
    success: { background: theme.successSurface, text: theme.success },
    warning: { background: theme.warningSurface, text: theme.warning },
    danger: { background: theme.errorSurface, text: theme.error },
    primary: { background: theme.primarySurface, text: theme.primaryStrong },
  };
  const selected = toneColors[tone];

  return (
    <View
      {...props}
      style={[styles.badge, { backgroundColor: selected.background }, style]}
    >
      <Text style={[styles.label, { color: selected.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: radius.round, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  label: { fontSize: typography.size.caption, fontWeight: typography.weight.bold },
});
