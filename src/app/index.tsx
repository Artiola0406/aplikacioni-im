import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';

/** Hapja e aplikacionit: vizitor → menu; i kyçur → panel sipas rolit (pa flash paneli i gabuar). */
export default function Index() {
  const { session, loading } = useSesioni();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#EE6C3A" />
        <Text style={styles.loadingText}>Po ngarkohet…</Text>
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
    padding: 24,
    backgroundColor: '#fff',
  },
  loadingText: { marginTop: 12, color: '#6B7280' },
});