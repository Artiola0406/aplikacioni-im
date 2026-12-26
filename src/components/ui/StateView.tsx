import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

import Button from './Button';

type Action = { label: string; onPress: () => void };

type Props = {
  title: string;
  description?: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  tone?: 'primary' | 'error' | 'warning';
  action?: Action;
  secondaryAction?: Action;
};

/** Pamja e përbashkët për gjendjet bosh dhe gabim. */
export default function StateView({ title, description, icon, tone = 'primary', action, secondaryAction }: Props) {
  const theme = useTheme();
  const tones = {
    primary: { color: theme.primaryStrong, background: theme.primarySurface },
    error: { color: theme.error, background: theme.errorSurface },
    warning: { color: theme.warning, background: theme.warningSurface },
  };
  const selected = tones[tone];

  return (
    <View style={styles.container}>
      <View style={[styles.circle, { backgroundColor: selected.background }]}>
        <Ionicons name={icon} size={40} color={selected.color} />
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>{title}</Text>
      {description ? <Text style={[styles.description, { color: theme.textSecondary }]}>{description}</Text> : null}
      {action ? <Button title={action.label} onPress={action.onPress} style={styles.button} /> : null}
      {secondaryAction ? (
        <Button title={secondaryAction.label} variant="ghost" onPress={secondaryAction.onPress} style={styles.button} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', alignSelf: 'stretch', padding: spacing.lg, gap: spacing.sm },
  circle: { width: 88, height: 88, borderRadius: radius.round, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold, textAlign: 'center' },
  description: { fontSize: typography.size.body, textAlign: 'center' },
  button: { alignSelf: 'stretch', marginTop: spacing.xs },
});
