import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { kyçu } from './hyrja';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import OfflineBanner from '@/components/ui/OfflineBanner';
import { useNetworkState } from '@/hooks/use-network-state';
import { spacing, typography, useTheme } from '@/theme';

const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function HyrjaForm() {
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();

  async function handleLogin() {
    const emailTrimmed = email.trim();
    if (!emailValide.test(emailTrimmed)) {
      setEmailError('Shkruaj një adresë emaili të vlefshme.');
    } else {
      setEmailError(undefined);
    }
    if (!password) {
      setPasswordError('Shkruaj fjalëkalimin.');
    } else {
      setPasswordError(undefined);
    }
    if (!emailValide.test(emailTrimmed) || !password) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const result = await kyçu(emailTrimmed, password);
      if (!result.ok) setError(result.error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.form}>
      <OfflineBanner />
      {error ? <Banner title="Nuk mundëm të hyjmë" message={error} variant="error" /> : null}
      <Input
        label="Email"
        icon="mail-outline"
        value={email}
        onChangeText={value => {
          setEmail(value);
          setError(null);
          setEmailError(undefined);
        }}
        placeholder="emri@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        error={emailError}
        returnKeyType="next"
      />
      <Input
        label="Fjalëkalimi"
        icon="lock-closed-outline"
        value={password}
        onChangeText={value => {
          setPassword(value);
          setError(null);
          setPasswordError(undefined);
        }}
        placeholder="Fjalëkalimi"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoComplete="password"
        textContentType="password"
        error={passwordError}
        trailingIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
        trailingAccessibilityLabel={showPassword ? 'Fsheh fjalëkalimin' : 'Shfaq fjalëkalimin'}
        onTrailingIconPress={() => setShowPassword(value => !value)}
        onSubmitEditing={handleLogin}
        returnKeyType="done"
      />
      <Link href="/harrova-fjalekalimin" style={[styles.link, { color: theme.primaryStrong }]}>
        Harrova fjalëkalimin
      </Link>
      <Button title="Hyr" onPress={handleLogin} loading={submitting} disabled={!isConnected} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.sm },
  link: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.sm,
    fontSize: typography.size.small,
    fontWeight: typography.weight.bold,
  },
});
