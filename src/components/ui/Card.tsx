import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, shadows, spacing, useTheme } from '@/theme';

export default function Card({ style, ...props }: ViewProps) {
  const theme = useTheme();

  return (
    <View
      {...props}
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.large,
    padding: spacing.md,
    ...shadows.small,
  },
});
