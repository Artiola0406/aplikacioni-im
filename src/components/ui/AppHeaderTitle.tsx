import { StyleSheet, Text, View } from 'react-native';

import AppLogo from '@/components/ui/AppLogo';
import Badge from '@/components/ui/Badge';
import { useRestorantin } from '@/hooks/use-restorantin';
import { spacing, typography, useTheme } from '@/theme';

export const COMPACT_HEADER_LOGO_SIZE = 40;

type Props = {
  logoSize?: number;
};

export default function AppHeaderTitle({ logoSize = COMPACT_HEADER_LOGO_SIZE }: Props) {
  const theme = useTheme();
  const { settings, loading } = useRestorantin();
  const displayName = settings?.name?.trim() || (loading ? '…' : '');
  const isOpen = settings?.is_open;

  return (
    <View style={styles.row}>
      <AppLogo size={logoSize} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          {displayName}
        </Text>
        {isOpen === undefined ? null : (
          <Badge label={isOpen ? '● Hapur tani' : '● Mbyllur'} tone={isOpen ? 'success' : 'danger'} style={styles.status} />
        )}
      </View>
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
  text: { flexShrink: 1, gap: spacing.xxs },
  status: { paddingVertical: spacing.xxs },
  title: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
});