import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import HyrjaForm from '@/auth/hyrja.tsx';
import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import { AppLogo } from '@/components/ui';
import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';
import { radius, spacing, typography, useTheme } from '@/theme';

export default function LoginScreen() {
  const { session } = useSesioni();
  const { redirect } = useLocalSearchParams<{ redirect?: string | string[] }>();
  const theme = useTheme();
  const stackScreenOptions = useStackScreenOptions();
  const headerHeight = useHeaderHeight();

  if (session) {
    return <PostLoginRedirect redirect={redirect} />;
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <Stack.Screen
        options={{
          ...stackScreenOptions,
          headerShown: true,
          title: 'Hyrja',
        }}
      />
      <EkraniMeTastiere
        contentContainerStyle={styles.scrollContent}
        keyboardVerticalOffset={headerHeight}
      >
          <View style={styles.hero}>
            <AppLogo size={88} />
            <Text style={[styles.title, { color: theme.text }]}>Mirë se erdhe</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Hyr në llogarinë tënde</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius.extraLarge }]}>
            <HyrjaForm />
            <Link href="/harrova-fjalekalimin" style={[styles.link, { color: theme.primary }]}>
              Harrova fjalëkalimin
            </Link>
            <Text style={[styles.signupText, { color: theme.textSecondary }]}>
              Nuk ke llogari?{' '}
              <Link href="/register" style={[styles.highlightText, { color: theme.primary }]}>
                Krijo llogari
              </Link>
            </Text>
          </View>
      </EkraniMeTastiere>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: spacing.md },
  hero: { alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  title: { fontSize: typography.size.title, fontWeight: '800' },
  subtitle: { fontSize: typography.size.body },
  card: { padding: spacing.lg, gap: spacing.md },
  link: { fontSize: 14, fontWeight: '700', textAlign: 'right' },
  signupText: { textAlign: 'center', marginTop: spacing.sm },
  highlightText: { fontWeight: '800' },
});
