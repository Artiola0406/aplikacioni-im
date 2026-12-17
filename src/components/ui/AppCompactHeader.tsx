import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
      <AppHeaderTitle logoSize={COMPACT_HEADER_LOGO_SIZE} />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xs,
  },
});