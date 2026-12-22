import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ButoniDil from '@/auth/ButoniDil';
import CilesimetNjoftimePush from '@/components/njoftimet/CilesimetNjoftimePush';
import { Card } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { radius, spacing, typography, useTheme } from '@/theme';

export default function CourierProfileScreen() {
  const theme = useTheme();
  const { userEmail } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]}>Profili i korrierit</Text>
        <Card style={styles.card}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
          <Text style={[styles.email, { color: theme.text }]}>{userEmail ?? '—'}</Text>
        </Card>
        <CilesimetNjoftimePush />
        <Pressable
          style={[styles.link, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={() => router.back()}
        >
          <Text style={[styles.linkText, { color: theme.text }]}>Kthehu te dërgesat</Text>
        </Pressable>
        <ButoniDil confirm style={styles.signOut} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: spacing.md, gap: spacing.md },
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
  signOut: { marginTop: spacing.xs },
});