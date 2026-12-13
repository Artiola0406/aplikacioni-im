import { Link } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { regjistrohu } from '@/auth/hyrja';
import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import { Button, Input } from '@/components/ui';
import AppLogo from '@/components/ui/AppLogo';
import { radius, shadows, spacing, typography, type ThemeColors, useTheme } from '@/theme';

export default function RegisterScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { session } = useSesioni();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    if (!fullName.trim()) {
      Alert.alert('Gabim', 'Shkruaj emrin e plotë.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Alert.alert('Gabim', 'Shkruaj një adresë emaili të vlefshme.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Gabim', 'Fjalëkalimi duhet të jetë të paktën 6 karaktere.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Gabim', 'Fjalëkalimet nuk përputhen.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await regjistrohu(email.trim(), password, fullName.trim());
      if (!result.ok) {
        Alert.alert('Gabim', result.error);
      } else if (!result.data) {
        Alert.alert(
          'Konfirmimi i emailit',
          'Konfirmimi me email është ende i aktivizuar në Supabase'
        );
      } else {
        Alert.alert('Sukses', 'Llogaria u krijua me sukses.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (session) {
    return <PostLoginRedirect />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.heroBubble}><AppLogo size={86} /></View>
            <Text style={styles.title}>Krijo llogari</Text>
            <Text style={styles.subtitle}>Regjistrohu për të porositur me shpejtësi.</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.field}>
              <Input
                label="Emri i plotë"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Shef i parë"
                autoCapitalize="words"
              />
            </View>

            <View style={styles.field}>
              <Input
                label="Email"
                icon="mail-outline"
                value={email}
                onChangeText={setEmail}
                placeholder="example@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.field}>
              <Input
                label="Fjalëkalimi"
                icon="lock-closed-outline"
                trailingIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                trailingAccessibilityLabel={showPassword ? 'Fsheh fjalëkalimin' : 'Shfaq fjalëkalimin'}
                onTrailingIconPress={() => setShowPassword(value => !value)}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry={!showPassword}
              />
            </View>

            <View style={styles.field}>
              <Input
                label="Konfirmo fjalëkalimin"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="••••••••"
                secureTextEntry={!showPassword}
              />
            </View>

            <Button
              title={submitting ? 'Duke regjistruar...' : 'Regjistrohu'}
              onPress={handleRegister}
              disabled={submitting}
              loading={submitting}
              style={styles.primaryButton}
            />

            <Text style={styles.signupText}>
              Ke llogari tashmë?{' '}
              <Link href="/login" style={styles.highlightText}>Hyr</Link>
            </Text>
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
  hero: { alignItems: 'center', paddingTop: spacing.xl, paddingBottom: spacing.md },
  heroBubble: {
    width: 110,
    height: 110,
    borderRadius: radius.extraLarge,
    backgroundColor: theme.primarySurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { fontSize: typography.size.title, fontWeight: '800', color: theme.text, marginBottom: spacing.xs },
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
  field: { marginBottom: spacing.md },
  primaryButton: { marginTop: spacing.sm },
  signupText: { textAlign: 'center', marginTop: spacing.lg, color: theme.textSecondary },
  highlightText: { color: theme.primary, fontWeight: '800' },
  });
}
