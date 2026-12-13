import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import HyrjaForm from '@/auth/hyrja.tsx';
import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import AppLogo from '@/components/ui/AppLogo';
import { radius, shadows, spacing, typography, type ThemeColors, useTheme } from '@/theme';

export default function LoginScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { session } = useSesioni();
  const { redirect } = useLocalSearchParams<{ redirect?: string | string[] }>();
  const [rememberMe, setRememberMe] = useState(true);

  if (session) {
    return <PostLoginRedirect redirect={redirect} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.heroBubble}><AppLogo size={94} /></View>
            <Text style={styles.title}>Mirë se erdhe</Text>
          </View>

          <View style={styles.card}>
            <HyrjaForm
              beforeSubmit={
                <View style={styles.rowBetween}>
                  <Pressable onPress={() => setRememberMe(value => !value)} style={styles.checkboxRow}>
                    <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]} />
                    <Text style={styles.checkText}>Më mbaj të kyçur</Text>
                  </Pressable>
                  <Link href="/register" style={styles.linkText}>Harrove fjalëkalimin?</Link>
                </View>
              }
            />

            <View style={styles.dividerRow}>
              <View style={styles.line} />
              <Text style={styles.orText}>Ose vazhdo me</Text>
              <View style={styles.line} />
            </View>

            <View style={styles.socialRow}>
              <Pressable style={styles.socialButton} onPress={() => Alert.alert('Së shpejti', 'Google do të jetë i disponueshëm së shpejti.')}>
                <Text style={styles.socialText}>Google</Text>
              </Pressable>
              <Pressable style={styles.socialButton} onPress={() => Alert.alert('Së shpejti', 'Apple do të jetë i disponueshëm së shpejti.')}>
                <Text style={styles.socialText}>Apple</Text>
              </Pressable>
            </View>

            <Text style={styles.signupText}>
              Nuk ke llogari?{' '}
              <Link href="/register" style={styles.highlightText}>Regjistrohu</Link>
            </Text>

            <Pressable
              onPress={() => router.replace('/(tabs)/home')}
              style={styles.visitorLink}
            >
              <Text style={styles.linkText}>Shfleto si vizitor →</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(theme: ThemeColors) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: theme.background },
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  hero: { paddingTop: spacing.xl, paddingBottom: spacing.md, alignItems: 'center' },
  heroBubble: {
    width: 120,
    height: 120,
    backgroundColor: theme.primarySurface,
    borderRadius: radius.extraLarge,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: typography.size.title, fontWeight: '800', color: theme.text, marginBottom: spacing.sm },
  subtitle: { fontSize: typography.size.small, color: theme.textSecondary },
  card: {
    backgroundColor: theme.surface,
    borderTopLeftRadius: radius.extraLarge,
    borderTopRightRadius: radius.extraLarge,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    ...shadows.small,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  checkboxRow: { flexDirection: 'row', alignItems: 'center' },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: radius.small,
    borderWidth: 1.5,
    borderColor: theme.primary,
    marginRight: spacing.sm,
  },
  checkboxChecked: { backgroundColor: theme.primary, borderColor: theme.primary },
  checkText: { color: theme.textSecondary, fontSize: 13 },
  linkText: { color: theme.primary, fontSize: 13, fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: theme.border },
  orText: { color: theme.textSecondary, paddingHorizontal: spacing.sm, fontSize: typography.size.caption },
  socialRow: { flexDirection: 'row', gap: spacing.sm },
  socialButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.medium,
    backgroundColor: theme.surfaceMuted,
    alignItems: 'center',
  },
  socialText: { color: theme.text, fontWeight: '700' },
  signupText: { textAlign: 'center', marginTop: spacing.lg, color: theme.textSecondary },
  highlightText: { color: theme.primary, fontWeight: '800' },
  visitorLink: { marginTop: spacing.sm, alignItems: 'center' },
  });
}
