import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import FloatingCartBar from '@/components/FloatingCartBar';
import MenuItemCard from '@/components/MenuItemCard';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { RESTAURANT, RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { supabase } from '@/lib/supabase';
import type { MenuItem } from '@/types';
import { productRowToMenuItem, type ProductRow } from '@/types/product';

const ALL_CATEGORY = 'Të gjitha';

export default function MenuTabScreen() {
  const [products, setProducts] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>(ALL_CATEGORY);
  const { addItem, itemCount, subtotalCents } = useCart();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      async function load() {
        setLoading(true);
        setError(null);
        const { data, error: dbError } = await supabase
          .from('products')
          .select('id, name, description, ingredients, price, category, image_url, is_available')
          .eq('is_available', true)
          .order('category', { ascending: true })
          .order('name', { ascending: true });

        if (!active) return;
        if (dbError) {
          setError(shpjegoGabiminSupabase(dbError.message));
          setProducts([]);
        } else {
          setProducts((data as ProductRow[]).map(productRowToMenuItem));
        }
        setLoading(false);
      }
      void load();
      return () => {
        active = false;
      };
    }, [])
  );

  const categories = useMemo(() => {
    const set = new Set<string>([ALL_CATEGORY]);
    products.forEach(p => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(item => {
      const matchesCategory = category === ALL_CATEGORY || item.category === category;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.ingredients.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [category, products, search]);

  const handleAdd = (item: MenuItem) => {
    if (!item.isAvailable) return;
    addItem(item, RESTAURANT_ID);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        data={visible}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View>
            <View style={styles.heroWrap}>
              {RESTAURANT.image ? (
                <>
                  <Image source={{ uri: RESTAURANT.image }} style={styles.heroImage} contentFit="cover" />
                  <View style={styles.heroOverlay} />
                </>
              ) : (
                <View style={[styles.heroImage, styles.heroEmpty]} />
              )}
              <Text style={styles.heroName}>{RESTAURANT.name}</Text>
              <Text style={styles.heroTag}>{RESTAURANT.tagline}</Text>
              {RESTAURANT.openHours || RESTAURANT.etaMinutes ? (
                <Text style={styles.heroMeta}>
                  {[RESTAURANT.openHours ? `🕒 ${RESTAURANT.openHours}` : null,
                    RESTAURANT.etaMinutes ? `⏱ ${RESTAURANT.etaMinutes}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              ) : null}
            </View>

            <View style={styles.searchWrap}>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Kërko në meny..."
                placeholderTextColor="#9ca3af"
                style={styles.searchInput}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {categories.map(cat => (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.chip, category === cat && styles.chipActive]}
                >
                  <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#EE6C3A" />
            </View>
          ) : error ? (
            <View style={styles.center}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : (
            <View style={styles.center}>
              <Text style={styles.emptyText}>Nuk u gjet asnjë produkt.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <MenuItemCard
            item={item}
            onAdd={handleAdd}
            onPress={() => router.push({ pathname: '/artikull/[id]', params: { id: item.id } })}
          />
        )}
      />

      {itemCount > 0 ? (
        <FloatingCartBar
          itemCount={itemCount}
          totalCents={subtotalCents}
          onPress={() => router.push('/(tabs)/cart')}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  list: { paddingHorizontal: 16, paddingBottom: 130 },
  heroWrap: {
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 14,
    marginTop: 8,
    minHeight: 150,
    justifyContent: 'flex-end',
    padding: 16,
  },
  heroImage: { ...StyleSheet.absoluteFill },
  heroEmpty: { backgroundColor: '#1F2937' },
  heroOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)' },
  heroName: { color: '#fff', fontSize: 28, fontWeight: '800', zIndex: 1 },
  heroTag: { color: '#fff', opacity: 0.92, marginTop: 4, zIndex: 1 },
  heroMeta: { color: '#fff', marginTop: 8, fontSize: 12, zIndex: 1 },
  searchWrap: { marginBottom: 12 },
  searchInput: {
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
  },
  chips: { gap: 8, paddingBottom: 12 },
  chip: { backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipActive: { backgroundColor: '#111827' },
  chipText: { color: '#374151', fontWeight: '700' },
  chipTextActive: { color: '#fff' },
  center: { padding: 24, alignItems: 'center' },
  errorText: { color: '#b91c1c', textAlign: 'center' },
  emptyText: { color: '#6B7280', textAlign: 'center', fontWeight: '600' },
});