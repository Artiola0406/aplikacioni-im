import { Link, Stack } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  caktoFjalekalimTeRi,
  dergoKodRikuperimi,
  verifikoKodRikuperimi,
} from '@/auth/hyrja';
import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import { AppLogo } from '@/components/ui';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import Input from '@/components/ui/Input';
import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';
import { radius, spacing, useTheme } from '@/theme';

type Step = 1 | 2 | 3;
/** Supabase e lejon kodin 6–10 shifra; gjatësia caktohet në Dashboard. */
const CODE_PATTERN = /^\d{6,10}$/;
const MAX_CODE_LENGTH = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const { session } = useSesioni();
  const theme = useTheme();
  const stackScreenOptions = useStackScreenOptions();
  const headerHeight = useHeaderHeight();
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const timeout = setTimeout(() => setCountdown(value => value - 1), 1000);
    return () => clearTimeout(timeout);
  }, [countdown]);

  if (finished && session) {
    return <PostLoginRedirect />;
  }

  async function sendCode() {
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Shkruaj një adresë emaili të vlefshme.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await dergoKodRikuperimi(email.trim());
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCountdown(60);
      setStep(2);
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode() {
    if (!CODE_PATTERN.test(code.trim())) {
      setError('Shkruaj të gjitha shifrat e kodit që të erdhi me email.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await verifikoKodRikuperimi(email.trim(), code.trim());
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setStep(3);
    } finally {
      setLoading(false);
    }
  }

  async function updatePassword() {
    if (password.length < 6) {
      setError('Fjalëkalimi duhet të ketë të paktën 6 karaktere.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Fjalëkalimet nuk përputhen.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await caktoFjalekalimTeRi(password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setFinished(true);
    } finally {
      setLoading(false);
    }
  }

  const title =
    step === 1 ? 'Rikupero fjalëkalimin' : step === 2 ? 'Shkruaj kodin' : 'Vendos fjalëkalim të ri';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <Stack.Screen
        options={{
          ...stackScreenOptions,
          headerShown: true,
          title: step === 1 ? 'Rikuperimi' : title,
        }}
      />
      <EkraniMeTastiere
        contentContainerStyle={styles.scrollContent}
        keyboardVerticalOffset={headerHeight}
      >
          <View style={styles.hero}>
            <AppLogo size={76} />
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>Hapi {step} nga 3</Text>
          </View>
          <View style={[styles.card, { backgroundColor: theme.surface, borderRadius: radius.extraLarge }]}>
            {error ? <Banner message={error} variant="error" /> : null}
            {finished && !session ? (
              <View style={styles.waiting}>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={[styles.waitingText, { color: theme.textSecondary }]}>
                  Po hapet llogaria jote…
                </Text>
              </View>
            ) : null}
            {!finished && step === 1 ? (
              <>
                <Text style={[styles.instruction, { color: theme.textSecondary }]}>
                  Shkruaj emailin e llogarisë për të marrë kodin e rikuperimit.
                </Text>
                <Input
                  label="Email"
                  icon="mail-outline"
                  value={email}
                  onChangeText={value => {
                    setEmail(value);
                    setError(null);
                  }}
                  placeholder="emri@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  onSubmitEditing={sendCode}
                  returnKeyType="send"
                />
                <Button title="Dërgo kodin" onPress={sendCode} loading={loading} />
              </>
            ) : null}
            {!finished && step === 2 ? (
              <>
                <Text style={[styles.instruction, { color: theme.textSecondary }]}>
                  Shkruaj kodin që dërguam te {email.trim()}. Nëse nuk e gjen, shiko edhe te mesazhet e
                  padëshiruara (Spam).
                </Text>
                <Input
                  label="Kodi i rikuperimit"
                  icon="key-outline"
                  value={code}
                  onChangeText={value => {
                    setCode(value.replace(/\D/g, '').slice(0, MAX_CODE_LENGTH));
                    setError(null);
                  }}
                  placeholder="123456"
                  keyboardType="number-pad"
                  maxLength={MAX_CODE_LENGTH}
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  onSubmitEditing={verifyCode}
                  returnKeyType="done"
                />
                <Button title="Verifiko kodin" onPress={verifyCode} loading={loading} />
                <Button
                  title={countdown > 0 ? `Ridërgo kodin (${countdown} s)` : 'Ridërgo kodin'}
                  onPress={sendCode}
                  loading={loading}
                  disabled={countdown > 0}
                  variant="secondary"
                />
                <Button
                  title="Ndrysho emailin"
                  onPress={() => {
                    setStep(1);
                    setError(null);
                  }}
                  variant="secondary"
                />
              </>
            ) : null}
            {!finished && step === 3 ? (
              <>
                <Input
                  label="Fjalëkalimi i ri"
                  icon="lock-closed-outline"
                  value={password}
                  onChangeText={value => {
                    setPassword(value);
                    setError(null);
                  }}
                  placeholder="Të paktën 6 karaktere"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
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
                    setError(null);
                  }}
                  placeholder="Shkruaj përsëri fjalëkalimin"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  textContentType="newPassword"
                  onSubmitEditing={updatePassword}
                  returnKeyType="done"
                />
                <Button title="Ruaj fjalëkalimin" onPress={updatePassword} loading={loading} />
              </>
            ) : null}
            {!finished ? (
              <Link href="/login" style={[styles.backLink, { color: theme.primary }]}>
                Kthehu te hyrja
              </Link>
            ) : null}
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
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 15 },
  card: { padding: spacing.xl, gap: spacing.md },
  instruction: { fontSize: 15, lineHeight: 22, marginBottom: spacing.sm },
  backLink: { textAlign: 'center', fontWeight: '700', marginTop: spacing.sm },
  waiting: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  waitingText: { fontSize: 15 },
});
