import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import { spacing, useTheme } from '@/theme';

/** Hapja e aplikacionit: vizitor → menu; i kyçur → panel sipas rolit (pa flash paneli i gabuar). */
export default function Index() {
  const theme = useTheme();
  const { session, loading } = useSesioni();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Po ngarkohet…</Text>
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
  loadingText: { marginTop: spacing.sm },
});