import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text } from 'react-native';

import { Button, Card } from '@/components/ui';
import { spacing, typography, useTheme } from '@/theme';

export default function GjendjaPaRrjet({ onRetry }: { onRetry: () => void }) {
  const theme = useTheme();

  return (
    <Card style={styles.container}>
      <Ionicons name="cloud-offline-outline" size={56} color={theme.textSecondary} />
      <Text style={[styles.title, { color: theme.text }]}>Nuk ka lidhje me internetin</Text>
      <Text style={[styles.description, { color: theme.textSecondary }]}>Kontrollo rrjetin dhe provo përsëri</Text>
      <Button title="Provo përsëri" variant="secondary" onPress={onRetry} />
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', padding: spacing.lg, marginTop: spacing.sm, gap: spacing.sm },
  title: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold, textAlign: 'center' },
  description: { textAlign: 'center' },
});
