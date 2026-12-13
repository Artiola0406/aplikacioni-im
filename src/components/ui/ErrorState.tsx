import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text } from 'react-native';

import { spacing, typography, useTheme } from '@/theme';

import Button from './Button';
import Card from './Card';

type Props = {
  title?: string;
  message?: string;
  onRetry?: () => void;
};

export default function ErrorState({ title = 'Ndodhi një gabim', message, onRetry }: Props) {
  const theme = useTheme();

  return (
    <Card style={styles.card}>
      <Ionicons name="alert-circle-outline" size={48} color={theme.error} />
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      {message ? <Text style={[styles.message, { color: theme.textSecondary }]}>{message}</Text> : null}
      {onRetry ? <Button title="Provo përsëri" variant="secondary" onPress={onRetry} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', padding: spacing.lg, gap: spacing.sm },
  title: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold, textAlign: 'center' },
  message: { fontSize: typography.size.body, textAlign: 'center' },
});
