import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

export default function AdminCouriersScreen() {
  const theme = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <View style={styles.container}>
        <EmptyState
          icon="bicycle-outline"
          title="Korrierët"
          description="Funksionaliteti vjen së shpejti."
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: spacing.md, justifyContent: 'center' },
});