import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

import GjendjaGabim from '@/components/GjendjaGabim';
import { formatMoney } from '@/lib/money';
import { getProductById } from '@/lib/products';
import { RESTAURANT_CONFIG, SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import type { MenuItem } from '@/types';

export default function DetajetProduktit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addItem, items, updateQuantity } = useCart();
  const [produkt, setProdukt] = useState<MenuItem | null>(null);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [gabimi, setGabimi] = useState<string | null>(null);

  useEffect(() => {
    let aktiv = true;

    async function ngarko() {
      if (!id) {
        setGabimi('Produkti nuk u gjet.');
        setDukeNgarkuar(false);
        return;
      }

      setDukeNgarkuar(true);
      const result = await getProductById(id);
      if (!aktiv) return;

      if (result.ok) {
        setProdukt(result.item);
        setGabimi(null);
      } else {
        setProdukt(null);
        setGabimi(result.message);
      }
      setDukeNgarkuar(false);
    }

    ngarko();
    return () => {
      aktiv = false;
    };
  }, [id]);

  const cartQty = produkt ? items.find(i => i.id === produkt.id)?.quantity ?? 0 : 0;

  const handleAdd = () => {
    if (!produkt) return;
    addItem(produkt, SINGLE_RESTAURANT_ID);
  };

  if (dukeNgarkuar) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Stack.Screen options={{ title: 'Produkti', headerShown: true }} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#EE6C3A" />
        </View>
      </SafeAreaView>
    );
  }

  if (gabimi || !produkt) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Stack.Screen options={{ title: 'Produkti', headerShown: true }} />
        <View style={styles.center}>
          <GjendjaGabim message={gabimi ?? 'Produkti nuk u gjet.'} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <Stack.Screen options={{ title: produkt.name, headerShown: true }} />
      <ScrollView contentContainerStyle={styles.content}>
        {produkt.image ? (
          <Image source={{ uri: produkt.image }} style={styles.image} contentFit="cover" />
        ) : (
          <View style={[styles.image, styles.imageEmpty]}>
            <Text style={styles.imageEmptyText}>Pa imazh</Text>
          </View>
        )}
        <Text style={styles.emri}>{produkt.name}</Text>
        <Text style={styles.kategoria}>{produkt.category}</Text>
        <Text style={styles.pershkrimi}>{produkt.description || RESTAURANT_CONFIG.description}</Text>
        <Text style={styles.cmimi}>{formatMoney(produkt.priceCents)}</Text>

        {cartQty > 0 ? (
          <View style={styles.qtyRow}>
            <Pressable
              style={styles.qtyButton}
              onPress={() => updateQuantity(produkt.id, -1)}
            >
              <Text style={styles.qtyButtonText}>−</Text>
            </Pressable>
            <Text style={styles.qtyValue}>{cartQty} në shportë</Text>
            <Pressable
              style={styles.qtyButton}
              onPress={() => updateQuantity(produkt.id, 1)}
            >
              <Text style={styles.qtyButtonText}>+</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable style={styles.addButton} onPress={handleAdd}>
            <Text style={styles.addButtonText}>+ Shto në shportë</Text>
          </Pressable>
        )}

        <Pressable style={styles.cartLink} onPress={() => router.push('/(tabs)/cart')}>
          <Text style={styles.cartLinkText}>Shko te shporta</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', padding: 20 },
  content: { padding: 20, paddingBottom: 40 },
  image: { width: '100%', height: 220, borderRadius: 20, marginBottom: 16 },
  imageEmpty: { backgroundColor: '#E5E7EB', alignItems: 'center', justifyContent: 'center' },
  imageEmptyText: { color: '#6B7280', fontSize: 14 },
  emri: { fontSize: 28, fontWeight: '800', color: '#111827', marginBottom: 4 },
  kategoria: { fontSize: 16, color: '#6B7280', marginBottom: 12 },
  pershkrimi: { fontSize: 16, lineHeight: 24, color: '#374151', marginBottom: 16 },
  cmimi: { fontSize: 24, fontWeight: '800', color: '#6f1d1b', marginBottom: 20 },
  addButton: {
    backgroundColor: '#0f172a',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addButtonText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    padding: 12,
  },
  qtyButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#111827',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyButtonText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  qtyValue: { fontWeight: '700', color: '#111827' },
  cartLink: { marginTop: 20, alignItems: 'center' },
  cartLinkText: { color: '#EE6C3A', fontWeight: '700', fontSize: 16 },
});