import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ButoniDil from '@/auth/ButoniDil';
import { useAuth } from '@/context/auth-context';

export default function AdminProfileScreen() {
  const { userEmail } = useAuth();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profili i administratorit</Text>
      <Text style={styles.email}>{userEmail}</Text>
      <Pressable style={styles.link} onPress={() => router.push('/(tabs)/home')}>
        <Text style={styles.linkText}>Kthehu te aplikacioni i klientit</Text>
      </Pressable>
      <ButoniDil />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#F4F4F6', gap: 12 },
  title: { fontSize: 22, fontWeight: '800' },
  email: { color: '#374151' },
  link: { backgroundColor: '#fff', padding: 14, borderRadius: 12 },
  linkText: { fontWeight: '700', color: '#111827' },
});