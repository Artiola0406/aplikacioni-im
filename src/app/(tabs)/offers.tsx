import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import GjendjaBosh from '@/components/GjendjaBosh';
import GjendjaGabim from '@/components/GjendjaGabim';
import GjendjaNgarkimi from '@/components/GjendjaNgarkimi';
import GjendjaPaRrjet from '@/components/GjendjaPaRrjet';
import MenuItemCard from '@/components/MenuItemCard';
import { SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { useProducts } from '@/hooks/use-products';
import { useNetworkState } from '@/hooks/use-network-state';
import type { MenuItem } from '@/types';

function isOfferCategory(category: string): boolean {
  return category.toLowerCase().includes('oferta');
}

export default function OffersScreen() {
  const { isConnected, refresh } = useNetworkState();
  const { products, loading, error, refetch } = useProducts();
  const { addItem } = useCart();

  const offers = useMemo(
    () => products.filter(item => isOfferCategory(item.category)),
    [products]
  );

  const handleAddItem = (item: MenuItem) => {
    addItem(item, SINGLE_RESTAURANT_ID);
  };

  const openProduct = (item: MenuItem) => {
    router.push({ pathname: '/artikull/[id]', params: { id: item.id } });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Oferta</Text>
        <Text style={styles.subtitle}>Produkte me kategori që përmend «Oferta».</Text>

        {!isConnected ? (
          <GjendjaPaRrjet onRetry={() => { refresh(); refetch(); }} />
        ) : loading && products.length === 0 ? (
          <GjendjaNgarkimi label="Po ngarkohen ofertat..." />
        ) : error && products.length === 0 ? (
          <GjendjaGabim message={error} onRetry={refetch} />
        ) : offers.length === 0 ? (
          <GjendjaBosh
            icon="pricetag-outline"
            title="Nuk ka oferta aktive"
            description="Shtoni produkte me kategori «Oferta» në Supabase ose shikoni menynë kryesore."
          />
        ) : (
          offers.map(item => (
            <Pressable key={item.id} onPress={() => openProduct(item)}>
              <MenuItemCard item={item} onAdd={handleAddItem} />
            </Pressable>
          ))
        )}

        {offers.length === 0 && products.length > 0 ? (
          <Pressable style={styles.linkButton} onPress={() => router.push('/(tabs)/home')}>
            <Text style={styles.linkButtonText}>Shiko të gjithë menynë</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F4F6' },
  content: { paddingHorizontal: 18, paddingTop: 24, paddingBottom: 110 },
  title: { fontSize: 30, fontWeight: '800', color: '#111827', marginBottom: 6 },
  subtitle: { color: '#6B7280', marginBottom: 18, fontSize: 14 },
  linkButton: {
    marginTop: 16,
    backgroundColor: '#111827',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  linkButtonText: { color: '#fff', fontWeight: '800' },
});