import { Ionicons } from '@expo/vector-icons';
import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { regjistrohu } from '@/auth/hyrja';
import { useSesioni } from '@/auth/sesioni';
import EkraniHyrjes from '@/components/EkraniHyrjes';
import PostLoginRedirect from '@/components/PostLoginRedirect';
import Banner from '@/components/ui/Banner';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import OfflineBanner from '@/components/ui/OfflineBanner';
import PhoneInput from '@/components/ui/PhoneInput';
import { useNetworkState } from '@/hooks/use-network-state';
import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  validoNumrinEKosovesNgaTekst,
} from '@/lib/telefoni-kosoves';
import { spacing, typography, useTheme } from '@/theme';

export default function RegisterScreen() {
  const { session } = useSesioni();
  const { redirect } = useLocalSearchParams<{ redirect?: string | string[] }>();
  const theme = useTheme();
  const { isConnected } = useNetworkState();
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
    if (phone.trim().length === 0) {
      nextErrors.phone = 'Shkruaj numrin e telefonit.';
    } else if (!validoNumrinEKosovesNgaTekst(phone)) {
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
    <EkraniHyrjes showLogo title="Krijo llogari" subtitle="Vetëm disa të dhëna dhe je gati.">
      <Input
        label="Emri dhe mbiemri"
        icon="person-outline"
        value={fullName}
        onChangeText={value => {
          setFullName(value);
          clearFieldError('fullName');
        }}
        placeholder="Emri Mbiemri"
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
        label="Telefoni"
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
        placeholder="Fjalëkalimi"
        secureTextEntry={!showPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        error={fieldErrors.password}
        trailingIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
        trailingAccessibilityLabel={showPassword ? 'Fsheh fjalëkalimin' : 'Shfaq fjalëkalimin'}
        onTrailingIconPress={() => setShowPassword(value => !value)}
      />
      <View style={styles.rule}>
        <Ionicons
          name={password.length >= 6 ? 'checkmark-circle' : 'ellipse-outline'}
          size={18}
          color={password.length >= 6 ? theme.success : theme.textSecondary}
        />
        <Text style={[styles.ruleText, { color: password.length >= 6 ? theme.success : theme.textSecondary }]}>
          Të paktën 6 karaktere
        </Text>
      </View>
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
      <OfflineBanner />
      <Button title="Krijo llogari" onPress={handleRegister} loading={submitting} disabled={!isConnected} />
      <Text style={[styles.signupText, { color: theme.textSecondary }]}>
        Ke llogari tashmë?{' '}
        <Link
          href={{ pathname: '/login', params: redirect ? { redirect } : {} }}
          replace
          style={[styles.highlightText, { color: theme.primaryStrong }]}
        >
          Hyr
        </Link>
      </Text>
    </EkraniHyrjes>
  );
}

const styles = StyleSheet.create({
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  ruleText: { fontSize: typography.size.small },
  signupText: { textAlign: 'center', paddingVertical: spacing.sm },
  highlightText: { fontWeight: typography.weight.extraBold },
});
