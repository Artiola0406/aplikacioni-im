import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ZileNjoftimet from '@/components/njoftimet/ZileNjoftimet';
import AppHeaderTitle, { COMPACT_HEADER_LOGO_SIZE } from '@/components/ui/AppHeaderTitle';
import { spacing, useTheme } from '@/theme';

/** Vendi i ziles, i lënë në të dy anët që logoja të mbetet saktë në mes. */
const ZILE_WIDTH = 48;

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
        <AppHeaderTitle logoSize={COMPACT_HEADER_LOGO_SIZE} />
        <View style={styles.zile}>
          <ZileNjoftimet />
        </View>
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
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: ZILE_WIDTH,
  },
  zile: { position: 'absolute', right: 0 },
});