import { Link, router, type Href } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import ButoniDil from '@/auth/ButoniDil';
import GjendjaBosh from '@/components/GjendjaBosh';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';

export default function ProfileScreen() {
  const { user, userEmail, isAuthenticated, loading: authLoading } = useAuth();
  const { isAdmin, isCourier, loading: profileLoading } = useProfile();

  if (authLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#EE6C3A" />
        </View>
      </SafeAreaView>
    );
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text style={styles.title}>Profili</Text>
          <GjendjaBosh
            icon="person-outline"
            title="Nuk je i kyçur"
            description="Hyr për të parë llogarinë dhe porositë e tua."
            buttonText="Hyr"
            onPress={() => router.push('/login')}
          />
          <Link href="/register" style={styles.registerLink}>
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
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Profili</Text>
        <View style={styles.card}>
          <View style={styles.profileRow}>
            <Ionicons name="person-circle-outline" size={28} color="#111827" />
            <View style={styles.profileInfo}>
              <Text style={styles.label}>Emri</Text>
              <Text style={styles.value}>{fullName}</Text>
            </View>
          </View>
          <Text style={styles.label}>Email</Text>
          <Text style={styles.value}>{userEmail ?? 'Përdorues'}</Text>
          <Text style={styles.label}>Telefoni</Text>
          <Text style={styles.value}>{phone}</Text>
          {!profileLoading && isAdmin ? (
            <Text style={styles.adminBadge}>Administrator restoranti</Text>
          ) : null}
        </View>

        {!profileLoading && isAdmin ? (
          <Pressable style={styles.action} onPress={() => router.push('/(admin)/(panel)')}>
            <Text style={styles.actionText}>Paneli i administratorit</Text>
          </Pressable>
        ) : null}

        {!profileLoading && isCourier ? (
          <Pressable
            style={styles.action}
            onPress={() => router.push('/(courier)/(panel)' as Href)}
          >
            <Text style={styles.actionText}>Paneli i korrierit</Text>
          </Pressable>
        ) : null}

        <Link href="/(tabs)/orders" style={styles.link}>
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
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, padding: 20, paddingBottom: 110 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 16 },
  registerLink: {
    marginTop: 16,
    textAlign: 'center',
    color: '#EE6C3A',
    fontWeight: '700',
  },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, gap: 6 },
  profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 10 },
  profileInfo: { flex: 1 },
  label: { color: '#6B7280', marginTop: 6 },
  value: { fontSize: 20, fontWeight: '700', color: '#111827' },
  adminBadge: { color: '#EE6C3A', fontWeight: '800', marginTop: 8 },
  action: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 },
  actionText: { fontSize: 16, fontWeight: '700', color: '#111827' },
  link: { color: '#EE6C3A', fontWeight: '700', marginBottom: 20 },
  logoutWrap: { marginTop: 'auto' },
  logoutButton: { marginTop: 0, backgroundColor: '#DC2626' },
});