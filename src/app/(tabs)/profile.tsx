import { Link, router, type Href } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import ButoniDil from '@/auth/ButoniDil';
import GjendjaBosh from '@/components/GjendjaBosh';
import Card from '@/components/ui/Card';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';
import { radius, spacing, typography, useTheme } from '@/theme';

export default function ProfileScreen() {
  const theme = useTheme();
  const tabBarHeight = useBottomTabBarHeight();
  const { user, userEmail, isAuthenticated, loading: authLoading } = useAuth();
  const { isAdmin, isCourier, loading: profileLoading } = useProfile();

  if (authLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={[styles.container, { paddingBottom: tabBarHeight + spacing.md }]}>
          <Text style={[styles.title, { color: theme.text }]}>Profili</Text>
          <GjendjaBosh
            icon="person-outline"
            title="Nuk je i kyçur"
            description="Hyr për të parë llogarinë dhe porositë e tua."
            buttonText="Hyr"
            onPress={() => router.push('/login')}
          />
          <Link href="/register" style={[styles.registerLink, { color: theme.primary }]}>
            Nuk ke llogari? Regjistrohu
          </Link>
        </View>
      </SafeAreaView>
    );
  }

  const metadata = user?.user_metadata ?? {};
  const fullName =
    typeof metadata.full_name === 'string' && metadata.full_name.trim()
      ? metadata.full_name
      : typeof metadata.name === 'string' && metadata.name.trim()
        ? metadata.name
        : 'Përdorues';
  const phone =
    typeof metadata.phone === 'string' && metadata.phone.trim()
      ? metadata.phone
      : typeof user?.phone === 'string' && user.phone.trim()
        ? user.phone
        : 'Nuk është shtuar';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={[styles.container, { paddingBottom: tabBarHeight + spacing.md }]}>
        <Text style={[styles.title, { color: theme.text }]}>Profili</Text>
        <Card style={styles.card}>
          <View style={styles.profileRow}>
            <Ionicons name="person-circle-outline" size={28} color={theme.text} />
            <View style={styles.profileInfo}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Emri</Text>
              <Text style={[styles.value, { color: theme.text }]}>{fullName}</Text>
            </View>
          </View>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Email</Text>
          <Text style={[styles.value, { color: theme.text }]}>{userEmail ?? 'Përdorues'}</Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Telefoni</Text>
          <Text style={[styles.value, { color: theme.text }]}>{phone}</Text>
          {!profileLoading && isAdmin ? (
            <Text style={[styles.adminBadge, { color: theme.primary }]}>Administrator restoranti</Text>
          ) : null}
        </Card>

        {!profileLoading && isAdmin ? (
          <Pressable style={[styles.action, { backgroundColor: theme.surface }]} onPress={() => router.push('/(admin)/(panel)')}>
            <Text style={[styles.actionText, { color: theme.text }]}>Paneli i administratorit</Text>
          </Pressable>
        ) : null}

        {!profileLoading && isCourier ? (
          <Pressable
            style={[styles.action, { backgroundColor: theme.surface }]}
            onPress={() => router.push('/(courier)/(panel)' as Href)}
          >
            <Text style={[styles.actionText, { color: theme.text }]}>Paneli i korrierit</Text>
          </Pressable>
        ) : null}

        <Link href="/(tabs)/orders" style={[styles.link, { color: theme.primary }]}>
          Porositë e mia
        </Link>

        <View style={styles.logoutWrap}>
          <ButoniDil confirm style={styles.logoutButton} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, padding: spacing.md },
  title: { fontSize: typography.size.title, fontWeight: '800', marginBottom: spacing.md },
  registerLink: { marginTop: spacing.md, textAlign: 'center', fontWeight: '700' },
  card: { marginBottom: spacing.md, gap: spacing.xs },
  profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm, gap: spacing.sm },
  profileInfo: { flex: 1 },
  label: { marginTop: spacing.xs },
  value: { fontSize: 20, fontWeight: '700' },
  adminBadge: { fontWeight: '800', marginTop: spacing.sm },
  action: { borderRadius: radius.large, padding: spacing.md, marginBottom: spacing.sm },
  actionText: { fontSize: typography.size.body, fontWeight: '700' },
  link: { fontWeight: '700', marginBottom: spacing.lg },
  logoutWrap: { marginTop: 'auto' },
  logoutButton: { marginTop: 0 },
});