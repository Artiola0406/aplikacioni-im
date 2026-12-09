import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ButoniDil from '@/auth/ButoniDil';
import { useAuth } from '@/context/auth-context';
import { useProfile } from '@/hooks/use-profile';

export default function ProfileScreen() {
  const { isAuthenticated, userEmail } = useAuth();
  const { isAdmin, loading } = useProfile();

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Profili</Text>

        {isAuthenticated ? (
          <View style={styles.card}>
            <Text style={styles.label}>Email</Text>
            <Text style={styles.value}>{userEmail ?? 'Përdorues'}</Text>
            {!loading && isAdmin ? <Text style={styles.adminBadge}>Administrator restoranti</Text> : null}
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.muted}>Nuk je i kyçur.</Text>
            <Pressable style={styles.button} onPress={() => router.push('/login')}>
              <Text style={styles.buttonText}>Hyr / Regjistrohu</Text>
            </Pressable>
          </View>
        )}

        {isAuthenticated && isAdmin ? (
          <Pressable style={styles.action} onPress={() => router.push('/(admin)/(panel)')}>
            <Text style={styles.actionText}>Paneli i administratorit</Text>
          </Pressable>
        ) : null}

        <Link href="/(tabs)/orders" style={styles.link}>
          Porositë e mia
        </Link>

        {isAuthenticated ? <ButoniDil /> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  container: { flex: 1, padding: 20, paddingBottom: 110 },
  title: { fontSize: 28, fontWeight: '800', marginBottom: 16 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, gap: 8 },
  label: { color: '#6B7280' },
  value: { fontSize: 18, fontWeight: '700', color: '#111827' },
  adminBadge: { color: '#EE6C3A', fontWeight: '800', marginTop: 4 },
  muted: { color: '#6B7280' },
  button: { backgroundColor: '#111827', borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '700' },
  action: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 },
  actionText: { fontSize: 16, fontWeight: '700', color: '#111827' },
  link: { color: '#EE6C3A', fontWeight: '700', marginBottom: 20 },
});