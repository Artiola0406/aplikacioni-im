import { Link, Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { regjistrohu } from '@/auth/hyrja';
import { useSesioni } from '@/auth/sesioni';
import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import { AppLogo } from '@/components/ui';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PhoneInput from '@/components/ui/PhoneInput';
import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  validoNumrinEKosovesNgaTekst,
} from '@/lib/telefoni-kosoves';
import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';
import { radius, spacing, typography, useTheme } from '@/theme';

export default function RegisterScreen() {
  const { session } = useSesioni();
  const { redirect } = useLocalSearchParams<{ redirect?: string | string[] }>();
  const theme = useTheme();
  const stackScreenOptions = useStackScreenOptions();
  const headerHeight = useHeaderHeight();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function clearFieldError(field: string) {
    setFieldErrors(current => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setError(null);
  }

  const handleRegister = async () => {
    const nextErrors: Record<string, string> = {};
    if (!fullName.trim()) nextErrors.fullName = 'Shkruaj emrin.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Shkruaj një adresë emaili të vlefshme.';
    }
    if (phone.length > 0 && !validoNumrinEKosovesNgaTekst(phone)) {
      nextErrors.phone = MESAZH_TELEFON_I_PAVLEFSHEM;
    }
    if (password.length < 6) {
      nextErrors.password = 'Fjalëkalimi duhet të ketë të paktën 6 karaktere.';
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Fjalëkalimet nuk përputhen.';
    }
    setFieldErrors(nextErrors);
    setError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await regjistrohu(email.trim(), password, fullName.trim(), phone.trim());
      if (!result.ok) setError(result.error);
    } finally {
      setSubmitting(false);
    }
  };

  if (session) {
    return <PostLoginRedirect redirect={redirect} />;
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <Stack.Screen
        options={{
          ...stackScreenOptions,
          headerShown: true,
          title: 'Regjistrimi',
        }}
      />
      <EkraniMeTastiere
        contentContainerStyle={styles.scrollContent}
        keyboardVerticalOffset={headerHeight}
      >
          <View style={styles.hero}>
            <AppLogo size={80} />
            <Text style={[styles.title, { color: theme.text }]}>Krijo llogari</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Plotëso të dhënat për të vazhduar.
            </Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius.extraLarge }]}>
            <Input
              label="Emri"
              icon="person-outline"
              value={fullName}
              onChangeText={value => {
                setFullName(value);
                clearFieldError('fullName');
              }}
              placeholder="Emri dhe mbiemri"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              error={fieldErrors.fullName}
            />
            <Input
              label="Email"
              icon="mail-outline"
              value={email}
              onChangeText={value => {
                setEmail(value);
                clearFieldError('email');
              }}
              placeholder="emri@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              error={fieldErrors.email}
            />
            <PhoneInput
              label="Telefoni (opsional)"
              icon="call-outline"
              value={phone}
              onChangeText={value => {
                setPhone(value);
                clearFieldError('phone');
              }}
              placeholder="044123456"
              error={fieldErrors.phone}
            />
            <Input
              label="Fjalëkalimi"
              icon="lock-closed-outline"
              value={password}
              onChangeText={value => {
                setPassword(value);
                clearFieldError('password');
              }}
              placeholder="Të paktën 6 karaktere"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              error={fieldErrors.password}
              trailingIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
              trailingAccessibilityLabel={showPassword ? 'Fsheh fjalëkalimin' : 'Shfaq fjalëkalimin'}
              onTrailingIconPress={() => setShowPassword(value => !value)}
            />
            <Input
              label="Konfirmo fjalëkalimin"
              icon="lock-closed-outline"
              value={confirmPassword}
              onChangeText={value => {
                setConfirmPassword(value);
                clearFieldError('confirmPassword');
              }}
              placeholder="Shkruaj përsëri fjalëkalimin"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              error={fieldErrors.confirmPassword}
              onSubmitEditing={handleRegister}
              returnKeyType="done"
            />
            {error ? <Banner message={error} variant="error" /> : null}
            <Button title="Krijo llogari" onPress={handleRegister} loading={submitting} />
            <Text style={[styles.signupText, { color: theme.textSecondary }]}>
              Ke llogari tashmë?{' '}
              <Link href="/login" style={[styles.highlightText, { color: theme.primary }]}>
                Hyr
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
  subtitle: { fontSize: typography.size.body, textAlign: 'center' },
  card: { padding: spacing.lg, gap: spacing.sm },
  signupText: { textAlign: 'center', marginTop: spacing.md },
  highlightText: { fontWeight: '800' },
});
