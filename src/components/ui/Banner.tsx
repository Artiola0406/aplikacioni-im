import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography, useTheme } from '@/theme';

type Props = {
  message: string;
  title?: string;
  variant?: 'info' | 'warning' | 'error';
};

export default function Banner({ message, title, variant = 'info' }: Props) {
  const theme = useTheme();
  const color = variant === 'error' ? theme.error : variant === 'warning' ? theme.warning : theme.primary;
  const icon = variant === 'error' ? 'alert-circle-outline' : variant === 'warning' ? 'warning-outline' : 'information-circle-outline';

  return (
    <View style={[styles.banner, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
      <Ionicons name={icon} size={22} color={color} />
      <View style={styles.content}>
        {title ? <Text style={[styles.title, { color: theme.text }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: theme.text }]}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderRadius: radius.medium, padding: spacing.md },
  content: { flex: 1, gap: spacing.xxs },
  title: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  message: { fontSize: typography.size.small },
});
