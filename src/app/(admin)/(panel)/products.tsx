import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { formatMoney, eurosToCents } from '@/data/restaurant-config';
import { supabase } from '@/lib/supabase';
import type { ProductRow } from '@/types';

export default function AdminProductsScreen() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error: dbError } = await supabase
      .from('products')
      .select('id, name, description, ingredients, price, category, image_url, is_available')
      .order('category')
      .order('name');
    if (dbError) {
      setError(shpjegoGabiminSupabase(dbError.message));
      setProducts([]);
    } else {
      setError(null);
      setProducts((data ?? []) as ProductRow[]);
    }
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator style={{ marginTop: 24 }} color="#EE6C3A" />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <FlatList
          data={products}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.muted}>Nuk ka produkte.</Text>}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.row, !item.is_available && styles.rowOff]}
              onPress={() =>
                router.push({ pathname: '/(admin)/ndrysho-produkt/[id]', params: { id: item.id } })
              }
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.meta}>
                  {item.category} · {formatMoney(eurosToCents(Number(item.price)))}
                </Text>
              </View>
              <Text style={styles.badge}>{item.is_available ? 'Aktiv' : 'Jo aktiv'}</Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F4F6' },
  list: { padding: 16 },
  error: { color: '#b91c1c', padding: 16 },
  muted: { textAlign: 'center', color: '#6B7280', marginTop: 24 },
  row: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowOff: { opacity: 0.75 },
  name: { fontWeight: '800', color: '#111827' },
  meta: { color: '#6B7280', marginTop: 4 },
  badge: { fontWeight: '700', color: '#EE6C3A' },
});