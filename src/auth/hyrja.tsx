// Ky komponent paraqet formularin e hyrjes me email dhe fjalëkalim.
// Kontrollon të dhënat dhe shfaq gabimet pa përsëritur logjikën te ekrani.
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Input } from '@/components/ui';
import { spacing, typography, useTheme } from '@/theme';
import { kyçu } from './hyrja';

const emailValide = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function HyrjaForm({ beforeSubmit }: { beforeSubmit?: ReactNode }) {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    const emailTrimmed = email.trim();
    if (!emailValide.test(emailTrimmed)) {
      setError('Shkruaj një adresë emaili të vlefshme.');
      return;
    }
    if (password.length < 6) {
      setError('Fjalëkalimi duhet të jetë të paktën 6 karaktere.');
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
    <View>
      <Input
        label="Email"
        icon="mail-outline"
        value={email}
        onChangeText={setEmail}
        placeholder="example@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        containerStyle={styles.field}
      />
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
        autoCapitalize="none"
        containerStyle={styles.field}
      />

      {error ? <Text style={[styles.error, { color: theme.error }]}>{error}</Text> : null}
      {beforeSubmit}

      <Button
        title={submitting ? 'Duke hyrë...' : 'Hyr'}
        onPress={handleLogin}
        loading={submitting}
        style={styles.primaryButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: spacing.md },
  error: { fontSize: typography.size.small, marginBottom: spacing.md },
  primaryButton: { marginBottom: spacing.md },
});
