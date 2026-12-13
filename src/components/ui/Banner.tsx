import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { radius, spacing, useAppTheme } from '@/theme';

type Props = {
  message: string;
  variant?: 'error' | 'success' | 'info';
};

export default function Banner({ message, variant = 'error' }: Props) {
  const theme = useAppTheme();
  const isError = variant === 'error';

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        {
          backgroundColor: isError ? theme.dangerSurface : theme.surface,
          borderColor: isError ? theme.danger : theme.border,
        },
      ]}
    >
      <Ionicons
        name={isError ? 'alert-circle-outline' : 'information-circle-outline'}
        size={20}
        color={isError ? theme.danger : theme.primary}
      />
      <Text style={[styles.message, { color: theme.text }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  message: { flex: 1, fontSize: 14, lineHeight: 20 },
});
