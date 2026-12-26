import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import { LoadingState } from '@/components/ui';
import { spacing, useTheme } from '@/theme';

/** Hapja e aplikacionit: vizitor → menu; i kyçur → panel sipas rolit (pa flash paneli i gabuar). */
export default function Index() {
  const theme = useTheme();
  const { session, loading } = useSesioni();

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <LoadingState label="Po hapet Porosia…" />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(tabs)/home" />;
  }

  return <PostLoginRedirect />;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
});