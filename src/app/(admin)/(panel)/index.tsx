import { router } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/lib/supabase';

export default function AdminDashboardScreen() {
  const [counts, setCounts] = useState({ products: 0, pendingOrders: 0 });
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        const [{ count: products }, { count: pendingOrders }] = await Promise.all([
          supabase.from('products').select('*', { count: 'exact', head: true }),
          supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        ]);
        if (!active) return;
        setCounts({ products: products ?? 0, pendingOrders: pendingOrders ?? 0 });
        setLoading(false);
      }
      void load();
      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>URBAN BITE — Admin</Text>
      {loading ? (
        <ActivityIndicator color="#EE6C3A" />
      ) : (
        <View style={styles.grid}>
          <View style={styles.card}>
            <Text style={styles.cardValue}>{counts.products}</Text>
            <Text style={styles.cardLabel}>Produkte</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardValue}>{counts.pendingOrders}</Text>
            <Text style={styles.cardLabel}>Në pritje</Text>
          </View>
        </View>
      )}
      <Pressable style={styles.button} onPress={() => router.push('/(admin)/(panel)/products')}>
        <Text style={styles.buttonText}>Menaxho produktet</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => router.push('/(admin)/(panel)/orders')}>
        <Text style={styles.buttonText}>Shiko porositë</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 16 },
  title: { fontSize: 24, fontWeight: '800', color: '#111827' },
  grid: { flexDirection: 'row', gap: 12 },
  card: { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E5E7EB' },
  cardValue: { fontSize: 28, fontWeight: '800', color: '#111827' },
  cardLabel: { color: '#6B7280', marginTop: 4 },
  button: { backgroundColor: '#111827', borderRadius: 12, padding: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '800' },
});