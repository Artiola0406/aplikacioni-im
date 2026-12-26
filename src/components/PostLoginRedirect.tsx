import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LoadingState, StateView } from '@/components/ui';
import { useProfile } from '@/hooks/use-profile';
import { resolvePostAuthHref } from '@/lib/auth-routes';
import { spacing, useTheme } from '@/theme';

type PostLoginRedirectProps = {
  /** Parametër i brendshëm (p.sh. nga checkout); vlerësohet vetëm për klientin. */
  redirect?: string | string[];
};

export default function PostLoginRedirect({ redirect }: PostLoginRedirectProps) {
  const theme = useTheme();
  const { role, loading, error, refresh } = useProfile();

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohet profili…" />
      </View>
    );
  }

  if (error || !role) {
    return (
      <SafeAreaView style={[styles.centered, { backgroundColor: theme.background }]}>
        <StateView
          illustration="gabim"
          title="Profili nuk u lexua"
          description={`${error ?? 'Roli nuk u identifikua.'} Nuk u ridrejtuam automatikisht që të mos hapet paneli i gabuar.`}
          action={{ label: 'Provo përsëri', onPress: () => void refresh() }}
        />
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
});