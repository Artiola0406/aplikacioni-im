import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import QuantityStepper from '@/components/QuantityStepper';
import { RESTAURANT_ID, formatMoney } from '@/data/restaurant-config';
import { useCart } from '@/context/cart-context';
import { mapProductRowToMenuItem } from '@/lib/products';
import { supabase } from '@/lib/supabase';
import type { MenuItem, ProductRow } from '@/types';

export default function DetajetProduktit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addItem, items, updateQuantity } = useCart();
  const [produkt, setProdukt] = useState<MenuItem | null>(null);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    async function ngarko() {
      const { data, error } = await supabase
        .from('products')
        .select('id, name, description, ingredients, price, category, image_url, is_available')
        .eq('id', id)
        .maybeSingle();
      if (error) setGabimi(shpjegoGabiminSupabase(error.message));
      else if (data) setProdukt(mapProductRowToMenuItem(data as ProductRow));
      else setGabimi('Produkti nuk u gjet.');
      setDukeNgarkuar(false);
    }
    ngarko();
  }, [id]);

  const cartQty = items.find(i => i.id === id)?.quantity ?? 0;

  const handleAdd = () => {
    if (!produkt || !produkt.isAvailable) return;
    for (let i = 0; i < quantity; i += 1) {
      addItem(produkt, RESTAURANT_ID);
    }
    Alert.alert('U shtua', `${produkt.name} u shtua në shportë.`, [
      { text: 'Vazhdo', style: 'cancel' },
      { text: 'Shporta', onPress: () => router.push('/(tabs)/cart') },
    ]);
  };

  if (dukeNgarkuar) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ActivityIndicator size="large" color="#EE6C3A" style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (gabimi || !produkt) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.error}>{gabimi ?? 'Produkti nuk u gjet.'}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ title: produkt.name, headerShown: true }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={{ uri: produkt.image }} style={styles.image} contentFit="cover" />
        <Text style={styles.category}>{produkt.category}</Text>
        <Text style={styles.name}>{produkt.name}</Text>
        <Text style={styles.price}>{formatMoney(produkt.priceCents)}</Text>
        <Text style={styles.section}>Përshkrimi</Text>
        <Text style={styles.body}>{produkt.description || '—'}</Text>
        <Text style={styles.section}>Përbërësit</Text>
        <Text style={styles.body}>{produkt.ingredients || '—'}</Text>

        {!produkt.isAvailable ? (
          <Text style={styles.unavailable}>Ky produkt nuk është i disponueshëm tani.</Text>
        ) : (
          <View style={styles.actions}>
            <QuantityStepper
              value={quantity}
              onDecrement={() => setQuantity(q => Math.max(1, q - 1))}
              onIncrement={() => setQuantity(q => q + 1)}
            />
            <Pressable style={styles.addButton} onPress={handleAdd}>
              <Text style={styles.addText}>Shto në shportë</Text>
            </Pressable>
          </View>
        )}

        {cartQty > 0 ? (
          <View style={styles.inCart}>
            <Text style={styles.inCartText}>Në shportë: {cartQty}</Text>
            <Pressable onPress={() => updateQuantity(produkt.id, 1)}>
              <Text style={styles.link}>+1</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F4F4F6' },
  content: { padding: 20, paddingBottom: 40 },
  error: { color: '#b91c1c', padding: 20 },
  image: { width: '100%', height: 220, borderRadius: 18, marginBottom: 12 },
  category: { color: '#6B7280', fontWeight: '600', marginBottom: 4 },
  name: { fontSize: 28, fontWeight: '800', color: '#111827' },
  price: { fontSize: 22, fontWeight: '800', color: '#6f1d1b', marginVertical: 10 },
  section: { fontSize: 16, fontWeight: '800', color: '#111827', marginTop: 12, marginBottom: 4 },
  body: { color: '#374151', lineHeight: 22 },
  unavailable: { marginTop: 16, color: '#dc2626', fontWeight: '700' },
  actions: { marginTop: 20, gap: 12 },
  addButton: { backgroundColor: '#111827', borderRadius: 14, padding: 14, alignItems: 'center' },
  addText: { color: '#fff', fontWeight: '800' },
  inCart: { marginTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inCartText: { color: '#374151', fontWeight: '600' },
  link: { color: '#EE6C3A', fontWeight: '800' },
});