import { StyleSheet, Text, View } from 'react-native';

import AppLogo from '@/components/ui/AppLogo';
import { spacing, typography, useTheme } from '@/theme';

export const COMPACT_HEADER_LOGO_SIZE = 34;

const APP_NAME = 'Porosia';

type Props = {
  logoSize?: number;
};

export default function AppHeaderTitle({ logoSize = COMPACT_HEADER_LOGO_SIZE }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <AppLogo size={logoSize} />
      <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
        {APP_NAME}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: '100%',
  },
  title: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
});