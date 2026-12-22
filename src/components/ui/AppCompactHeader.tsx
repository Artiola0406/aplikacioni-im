import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ZileNjoftimet from '@/components/njoftimet/ZileNjoftimet';
import AppHeaderTitle, { COMPACT_HEADER_LOGO_SIZE } from '@/components/ui/AppHeaderTitle';
import { spacing, useTheme } from '@/theme';

export default function AppCompactHeader() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.shell,
        {
          paddingTop: insets.top,
          backgroundColor: theme.background,
        },
      ]}
    >
      <View style={styles.rresht}>
        <View style={styles.logo}>
          <AppHeaderTitle logoSize={COMPACT_HEADER_LOGO_SIZE} />
        </View>
        <ZileNjoftimet />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
  rresht: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  logo: { flex: 1 },
});