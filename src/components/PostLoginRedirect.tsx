import { Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useProfile } from '@/hooks/use-profile';
import { resolvePostAuthHref } from '@/lib/auth-routes';

type PostLoginRedirectProps = {
  /** Parametër i brendshëm (p.sh. nga checkout); vlerësohet vetëm për klientin. */
  redirect?: string | string[];
};

export default function PostLoginRedirect({ redirect }: PostLoginRedirectProps) {
  const { role, loading, error, refresh } = useProfile();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#EE6C3A" />
        <Text style={styles.loadingText}>Po ngarkohet profili…</Text>
      </View>
    );
  }

  if (error || !role) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorTitle}>Profili nuk u lexua</Text>
        <Text style={styles.errorBody}>
          {error ?? 'Roli nuk u identifikua — nuk u bë ridrejtim automatik.'}
          {'\n\n'}
          Nuk u ridrejtuam automatikisht që të mos hapet paneli i gabuar.
        </Text>
        <Pressable style={styles.retryButton} onPress={refresh}>
          <Text style={styles.retryText}>Provo përsëri</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return <Redirect href={resolvePostAuthHref(role, redirect)} />;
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
  errorTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 8 },
  errorBody: { color: '#374151', textAlign: 'center', marginBottom: 20, lineHeight: 22 },
  retryButton: {
    backgroundColor: '#EE6C3A',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  retryText: { color: '#fff', fontWeight: '800' },
});