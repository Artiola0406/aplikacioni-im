import { Redirect } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useProfile } from '@/hooks/use-profile';
import { resolvePostAuthHref } from '@/lib/auth-routes';
import { radius, spacing, useTheme } from '@/theme';

type PostLoginRedirectProps = {
  /** Parametër i brendshëm (p.sh. nga checkout); vlerësohet vetëm për klientin. */
  redirect?: string | string[];
};

export default function PostLoginRedirect({ redirect }: PostLoginRedirectProps) {
  const theme = useTheme();
  const { role, loading, error, refresh } = useProfile();

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Po ngarkohet profili…</Text>
      </View>
    );
  }

  if (error || !role) {
    return (
      <SafeAreaView style={[styles.centered, { backgroundColor: theme.background }]}>
        <Text style={[styles.errorTitle, { color: theme.text }]}>Profili nuk u lexua</Text>
        <Text style={[styles.errorBody, { color: theme.textSecondary }]}>
          {error ?? 'Roli nuk u identifikua — nuk u bë ridrejtim automatik.'}
          {'\n\n'}
          Nuk u ridrejtuam automatikisht që të mos hapet paneli i gabuar.
        </Text>
        <Pressable style={[styles.retryButton, { backgroundColor: theme.primary }]} onPress={refresh}>
          <Text style={[styles.retryText, { color: theme.onPrimary }]}>Provo përsëri</Text>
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
    padding: spacing.lg,
  },
  loadingText: { marginTop: spacing.sm },
  errorTitle: { fontSize: 18, fontWeight: '800', marginBottom: spacing.sm },
  errorBody: { textAlign: 'center', marginBottom: spacing.lg, lineHeight: 22 },
  retryButton: {
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  retryText: { fontWeight: '800' },
});