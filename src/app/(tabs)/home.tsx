import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

import MenuItemCard from '@/components/MenuItemCard';
import FloatingCartBar from '@/components/FloatingCartBar';
import GjendjaBosh from '@/components/GjendjaBosh';
import GjendjaGabim from '@/components/GjendjaGabim';
import GjendjaNgarkimi from '@/components/GjendjaNgarkimi';
import GjendjaPaRrjet from '@/components/GjendjaPaRrjet';
import { RESTAURANT_CONFIG, SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { useProducts } from '@/hooks/use-products';
import { useNetworkState } from '@/hooks/use-network-state';
import type { MenuItem } from '@/types';

export default function HomeMenuScreen() {
  const restaurant = RESTAURANT_CONFIG;
  const [selectedCategory, setSelectedCategory] = useState<string>('Të gjitha');
  const [liked, setLiked] = useState(false);
  const { addItem, subtotalCents, itemCount } = useCart();
  const { products, loading, error, refetch } = useProducts();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();

  const categories = useMemo(() => {
    const unique = new Set<string>(['Të gjitha']);
    products.forEach(item => unique.add(item.category));
    return Array.from(unique);
  }, [products]);

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'Të gjitha') return products;
    return products.filter(item => item.category === selectedCategory);
  }, [products, selectedCategory]);

  const handleAddItem = (item: MenuItem) => {
    addItem(item, SINGLE_RESTAURANT_ID);
  };

  const openProduct = (item: MenuItem) => {
    router.push({ pathname: '/artikull/[id]', params: { id: item.id } });
  };

  if (!isConnected && !loading && products.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <GjendjaPaRrjet onRetry={() => { refreshNetwork(); refetch(); }} />
      </SafeAreaView>
    );
  }

  if (loading && products.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <GjendjaNgarkimi label="Po ngarkohet menuja..." />
      </SafeAreaView>
    );
  }

  if (error && products.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <GjendjaGabim message={error} onRetry={refetch} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        {!isConnected ? (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>Pa lidhje interneti — disa funksione mund të mos punojnë</Text>
          </View>
        ) : null}

        <View style={styles.heroWrap}>
          {restaurant.image ? (
            <>
              <Image source={{ uri: restaurant.image }} style={styles.heroImage} contentFit="cover" />
              <View style={styles.heroOverlay} />
            </>
          ) : (
            <View style={[styles.heroImage, styles.heroEmpty]} />
          )}
          {restaurant.discount > 0 ? (
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>-{restaurant.discount}% ZBRITJE</Text>
            </View>
          ) : null}
          <View style={styles.heroTextWrap}>
            <Text style={styles.name}>{restaurant.name}</Text>
            {restaurant.cuisine.length > 0 ? (
              <Text style={styles.tags}>{restaurant.cuisine.join(' · ')}</Text>
            ) : null}
            <View style={styles.metaRow}>
              {restaurant.etaMinutes ? <Text style={styles.metaPill}>⏱ {restaurant.etaMinutes}</Text> : null}
              {restaurant.rating > 0 ? <Text style={styles.metaPill}>★ {restaurant.rating}</Text> : null}
              {restaurant.distanceKm > 0 ? (
                <Text style={styles.metaPill}>{restaurant.distanceKm.toFixed(1)} km</Text>
              ) : null}
            </View>
          </View>
          <Pressable onPress={() => setLiked(v => !v)} style={styles.likeButton}>
            <Text style={styles.circleText}>{liked ? '♥' : '♡'}</Text>
          </Pressable>
        </View>

        <View style={styles.whiteCard}>
          <Text style={styles.descriptionTitle}>Përshkruaj</Text>
          <Text style={styles.description}>{restaurant.description}</Text>
          {restaurant.openHours ? (
            <View style={styles.openRow}>
              <Text style={styles.openHour}>🕒 {restaurant.openHours}</Text>
            </View>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {categories.map(category => (
              <Pressable
                key={category}
                style={[styles.categoryChip, selectedCategory === category && styles.categoryChipActive]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text style={[styles.categoryText, selectedCategory === category && styles.categoryTextActive]}>
                  {category}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.menuList}>
            {visibleItems.length === 0 ? (
              <GjendjaBosh
                icon="restaurant-outline"
                title="Menu bosh"
                description="Nuk ka produkte në këtë kategori. Provo një kategori tjetër ose kontrollo Supabase."
              />
            ) : (
              visibleItems.map(item => (
                <Pressable key={item.id} onPress={() => openProduct(item)}>
                  <MenuItemCard item={item} onAdd={handleAddItem} />
                </Pressable>
              ))
            )}
          </View>
        </View>
      </ScrollView>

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
  content: { paddingBottom: 120 },
  offlineBanner: {
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginHorizontal: 18,
    marginTop: 8,
    marginBottom: 4,
  },
  offlineBannerText: { color: '#fff', fontWeight: '700', textAlign: 'center', fontSize: 13 },
  heroWrap: { position: 'relative', height: 260 },
  heroImage: { width: '100%', height: '100%' },
  heroEmpty: { backgroundColor: '#1F2937' },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.26)',
  },
  likeButton: {
    position: 'absolute',
    top: 26,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.26)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    zIndex: 2,
  },
  circleText: { color: '#fff', fontSize: 24, fontWeight: '700' },
  heroBadge: {
    position: 'absolute',
    top: 26,
    right: 64,
    zIndex: 2,
    backgroundColor: '#EE6C3A',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroBadgeText: { color: '#fff', fontWeight: '800' },
  heroTextWrap: { position: 'absolute', left: 18, right: 18, bottom: 18, zIndex: 2 },
  name: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 6 },
  tags: { color: '#fff', opacity: 0.9, marginBottom: 10 },
  metaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  metaPill: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    color: '#fff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    overflow: 'hidden',
    fontSize: 12,
  },
  whiteCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -22,
    paddingLeft: 18,
    paddingRight: 18,
    paddingTop: 18,
    paddingBottom: 28,
  },
  descriptionTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 6 },
  description: { color: '#6B7280', fontSize: 13, lineHeight: 20 },
  openRow: { marginTop: 12 },
  openHour: { color: '#111827', fontWeight: '600' },
  chipsRow: { marginTop: 18, paddingBottom: 8, gap: 8 },
  categoryChip: { backgroundColor: '#F3F4F6', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10 },
  categoryChipActive: { backgroundColor: '#111827' },
  categoryText: { color: '#374151', fontWeight: '700' },
  categoryTextActive: { color: '#fff' },
  menuList: { marginTop: 18 },
});