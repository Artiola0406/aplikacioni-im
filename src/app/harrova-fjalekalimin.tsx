import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {
  caktoFjalekalimTeRi,
  dergoKodRikuperimi,
  verifikoKodRikuperimi,
} from '@/auth/hyrja';
import { useSesioni } from '@/auth/sesioni';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import EkraniHyrjes from '@/components/EkraniHyrjes';
import Input from '@/components/ui/Input';
import OfflineBanner from '@/components/ui/OfflineBanner';
import { useNetworkState } from '@/hooks/use-network-state';
import { spacing, typography, useTheme } from '@/theme';

type Step = 1 | 2 | 3;
/** Supabase e lejon kodin 6–10 shifra; gjatësia caktohet në Dashboard. */
const CODE_PATTERN = /^\d{6,10}$/;
const MAX_CODE_LENGTH = 10;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordScreen() {
  const { session } = useSesioni();
  const theme = useTheme();
  const { isConnected } = useNetworkState();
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
    <EkraniHyrjes title={title} subtitle={`Hapi ${step} nga 3`}>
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
          <Button title="Dërgo kodin" onPress={sendCode} loading={loading} disabled={!isConnected} />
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
          <Button title="Verifiko kodin" onPress={verifyCode} loading={loading} disabled={!isConnected} />
          <Button
            title={countdown > 0 ? `Ridërgo kodin (${countdown} s)` : 'Ridërgo kodin'}
            onPress={sendCode}
            loading={loading}
            disabled={countdown > 0 || !isConnected}
            variant="secondary"
          />
          <Button
            title="Ndrysho emailin"
            onPress={() => {
              setStep(1);
              setError(null);
            }}
            variant="ghost"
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
          <Button title="Ruaj fjalëkalimin" onPress={updatePassword} loading={loading} disabled={!isConnected} />
        </>
      ) : null}
      {!finished ? <OfflineBanner /> : null}
      {!finished ? (
        <Link href="/login" style={[styles.backLink, { color: theme.primaryStrong }]}>
          Kthehu te hyrja
        </Link>
      ) : null}
    </EkraniHyrjes>
  );
}

const styles = StyleSheet.create({
  instruction: { fontSize: typography.size.body },
  backLink: { textAlign: 'center', fontWeight: typography.weight.bold, paddingVertical: spacing.sm },
  waiting: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl },
  waitingText: { fontSize: typography.size.body },
});
