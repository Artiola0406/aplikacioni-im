import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text } from 'react-native';

import { spacing, typography, useTheme } from '@/theme';

import Button from './Button';
import Card from './Card';

type Props = {
  title: string;
  description?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
  buttonText?: string;
  onPress?: () => void;
};

export default function EmptyState({
  title,
  description,
  icon = 'file-tray-outline',
  buttonText,
  onPress,
}: Props) {
  const theme = useTheme();

  return (
    <Card style={styles.card}>
      <Ionicons name={icon} size={48} color={theme.textSecondary} />
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {description ? <Text style={[styles.description, { color: theme.textSecondary }]}>{description}</Text> : null}
      {buttonText && onPress ? <Button title={buttonText} onPress={onPress} style={styles.button} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', padding: spacing.lg, gap: spacing.sm },
  title: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold, textAlign: 'center' },
  description: { fontSize: typography.size.body, textAlign: 'center' },
  button: { marginTop: spacing.sm },
});
