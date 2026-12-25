import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import ButoniDil from '@/auth/ButoniDil';
import CilesimetNjoftimePush from '@/components/njoftimet/CilesimetNjoftimePush';
import { Card } from '@/components/ui';
import ZonaERrezikut from '@/components/ZonaERrezikut';
import { useAuth } from '@/context/auth-context';
import { hapPolitikenEPrivatesise } from '@/lib/legal/hapPolitiken';
import { radius, spacing, typography, useTheme } from '@/theme';

export default function AdminProfileScreen() {
  const theme = useTheme();
  const { userEmail } = useAuth();

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>Profili i administratorit</Text>
        <Card style={styles.card}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
          <Text style={[styles.email, { color: theme.text }]}>{userEmail ?? '—'}</Text>
        </Card>
        <CilesimetNjoftimePush />
        <Pressable
          style={[styles.link, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={() => router.push('/(tabs)/home')}
        >
          <Text style={[styles.linkText, { color: theme.text }]}>Kthehu te aplikacioni i klientit</Text>
        </Pressable>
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
  email: { fontSize: typography.size.body, fontWeight: typography.weight.bold },
  link: {
    borderWidth: 1,
    borderRadius: radius.large,
    padding: spacing.md,
  },
  linkText: { fontWeight: typography.weight.bold },
  privacy: { fontWeight: typography.weight.bold },
  signOut: { marginTop: spacing.xs },
});