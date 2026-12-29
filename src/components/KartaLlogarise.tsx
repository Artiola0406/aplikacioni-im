import { StyleSheet, Text, View } from 'react-native';

import { Badge, Button, Card } from '@/components/ui';
import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  name: string;
  email: string | null;
  roleLabel?: string;
  actionLabel?: string;
  onAction?: () => void;
};

function firstLetter(name: string, email: string | null): string {
  const source = name.trim() || email?.trim() || 'P';
  return source.charAt(0).toLocaleUpperCase('sq');
}

export default function KartaLlogarise({ name, email, roleLabel, actionLabel, onAction }: Props) {
  const theme = useTheme();

  return (
    <Card style={styles.card}>
      <View style={[styles.avatar, { backgroundColor: theme.primarySurface }]}>
        <Text style={[styles.letter, { color: theme.primaryStrong }]}>{firstLetter(name, email)}</Text>
      </View>
      <View style={styles.text}>
        <Text style={[styles.name, { color: theme.text }]}>{name.trim() || 'Llogaria ime'}</Text>
        <Text
          numberOfLines={1}
          ellipsizeMode="middle"
          style={[styles.email, { color: theme.textSecondary }]}
        >
          {email ?? '—'}
        </Text>
        {roleLabel ? <Badge label={roleLabel} tone="primary" /> : null}
      </View>
      {actionLabel && onAction ? (
        <Button title={actionLabel} variant="secondary" size="sm" onPress={onAction} />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: { fontSize: typography.size.title, fontWeight: typography.weight.bold },
  text: { flex: 1, gap: spacing.xxs },
  name: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  email: { fontSize: typography.size.small },
});
