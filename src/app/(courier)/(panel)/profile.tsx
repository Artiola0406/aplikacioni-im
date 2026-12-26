import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import ButoniDil from '@/auth/ButoniDil';
import CilesimetNjoftimePush from '@/components/njoftimet/CilesimetNjoftimePush';
import { Card } from '@/components/ui';
import ZonaERrezikut from '@/components/ZonaERrezikut';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { hapPolitikenEPrivatesise } from '@/lib/legal/hapPolitiken';
import { spacing, typography, useTheme } from '@/theme';

export default function CourierProfileScreen() {
  const theme = useTheme();
  const { userEmail } = useAuth();
  const { profile } = useProfile();

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>Profili i korrierit</Text>
        <Card style={styles.card}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Emri</Text>
          <Text style={[styles.value, { color: theme.text }]}>{profile?.full_name?.trim() || '—'}</Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Telefoni</Text>
          <Text style={[styles.value, { color: theme.text }]}>{profile?.phone?.trim() || '—'}</Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
          <Text style={[styles.value, { color: theme.text }]}>{userEmail ?? '—'}</Text>
        </Card>
        <CilesimetNjoftimePush />
        <Pressable onPress={() => void hapPolitikenEPrivatesise()} accessibilityRole="link">
          <Text style={[styles.privacy, { color: theme.primary }]}>Politika e privatësisë</Text>
        </Pressable>
        <ButoniDil confirm style={styles.signOut} />
        <ZonaERrezikut shkoTeMenyja />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flexGrow: 1, padding: spacing.md, gap: spacing.md },
  title: { fontSize: typography.size.title, fontWeight: typography.weight.bold },
  card: { gap: spacing.xxs },
  label: { fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  value: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  privacy: { fontWeight: typography.weight.bold },
  signOut: { marginTop: spacing.xs },
});