import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { EkraniListaMeTastiere } from '@/components/EkraniMeTastiere';
import { EmptyState, ErrorState, OfflineBanner } from '@/components/ui';
import FloatingCartBar from '@/components/FloatingCartBar';
import ProductCard, { ProductCardSkeleton } from '@/components/ProductCard';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { useNetworkState } from '@/hooks/use-network-state';
import { supabase } from '@/lib/supabase';
import { useRestorantin } from '@/hooks/use-restorantin';
import { zgjidhBuriminFotoProduktit } from '@/lib/burimi-foto-produktit';
import { radius, spacing, useAppTheme } from '@/theme';
import type { Product } from '@/types';
import { productListSelect, productRowToMenuItem, type ProductRow } from '@/types/product';

const ALL_CATEGORY = 'Të gjitha';
const NUM_COLUMNS = 2;

export default function HomeScreen() {
  const theme = useAppTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY);
  const [search, setSearch] = useState('');

  const { addItem, subtotalCents, itemCount } = useCart();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();
  const { settings: restaurantSettings } = useRestorantin();

  const [reloadTick, setReloadTick] = useState(0);

  const refetchProducts = useCallback(() => {
    setReloadTick(v => v + 1);
  }, []);

  useEffect(() => {
    let aktiv = true;

    async function ngarko() {
      setLoading(true);
      setError(null);
      const { data, error: dbError } = await supabase
        .from('products')
        .select(productListSelect)
        .order('category', { ascending: true })
        .order('name', { ascending: true });

      if (!aktiv) return;

      if (dbError) {
        setError(shpjegoGabiminSupabase(dbError.message));
        setProducts([]);
      } else {
        setProducts((data as ProductRow[]).map(productRowToMenuItem));
      }
      setLoading(false);
      setRefreshing(false);
    }

    void ngarko();
    return () => {
      aktiv = false;
    };
  }, [reloadTick]);

  useEffect(() => {
    if (products.length === 0) return;
    const urls: string[] = [];
    for (const product of products.slice(0, 6)) {
      const burim = zgjidhBuriminFotoProduktit(
        product.name,
        product.imageUrl,
        'thumb'
      );
      if (burim?.lloji === 'url') {
        urls.push(burim.uri);
      }
    }
    if (urls.length > 0) {
      void Promise.all(urls.map(uri => Image.prefetch(uri)));
    }
  }, [products]);

  const onRefresh = useCallback(() => {
    refreshNetwork();
    setRefreshing(true);
    setReloadTick(v => v + 1);
  }, [refreshNetwork]);

  const categories = useMemo(() => {
    const unique = new Set<string>();
    products.forEach(p => {
      if (p.category) unique.add(p.category);
    });
    return [ALL_CATEGORY, ...Array.from(unique).sort((a, b) => a.localeCompare(b, 'sq'))];
  }, [products]);

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(item => {
      const catOk = selectedCategory === ALL_CATEGORY || item.category === selectedCategory;
      const nameOk = !q || item.name.toLowerCase().includes(q);
      return catOk && nameOk;
    });
  }, [products, search, selectedCategory]);

  const restaurantClosed = restaurantSettings?.is_open === false;

  const openProduct = useCallback((item: Product) => {
    router.push({ pathname: '/artikull/[id]', params: { id: item.id } });
  }, []);

  const handleAdd = useCallback(
    (item: Product) => {
      if (!item.isAvailable || !isConnected) return;
      addItem(item, SINGLE_RESTAURANT_ID);
    },
    [addItem, isConnected]
  );

  const keyExtractor = useCallback((item: Product) => item.id, []);

  const renderProductItem = useCallback(
    ({ item }: { item: Product }) => (
      <View style={styles.gridCell}>
        <ProductCard
          item={item}
          onPress={() => openProduct(item)}
          onAdd={handleAdd}
          addDisabled={!isConnected}
        />
      </View>
    ),
    [handleAdd, isConnected, openProduct]
  );

  if (!isConnected && !loading && products.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.offlineOnly}>
          <OfflineBanner forceShow />
          <ErrorState
            title="Nuk ka lidhje me internetin"
            message="Kontrollo rrjetin dhe provo përsëri."
            onRetry={() => {
              refreshNetwork();
              refetchProducts();
            }}
          />
        </View>
      </View>
    );
  }

  if (loading && products.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.skeletonGrid}>
          {Array.from({ length: 6 }).map((_, i) => (
            <View key={i} style={styles.gridCell}>
              <ProductCardSkeleton />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (error && products.length === 0) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.offlineOnly}>
          <ErrorState message={error} onRetry={refetchProducts} />
        </View>
      </View>
    );
  }

  const listHeader = (
    <View>
      <OfflineBanner />

      {__DEV__ ? (
        <Pressable
          onPress={() => router.push('/dev-harta' as Href)}
          style={StyleSheet.flatten([
            styles.devLink,
            { backgroundColor: theme.surfaceMuted, borderColor: theme.border },
          ])}
          accessibilityRole="button"
          accessibilityLabel="Provë harte zhvillim"
        >
          <Text style={StyleSheet.flatten([styles.devLinkText, { color: theme.primary }])}>
            Provë harte (zhvillim)
          </Text>
        </Pressable>
      ) : null}

      {restaurantClosed ? (
        <View style={[styles.closedBanner, { backgroundColor: theme.dangerSurface, borderColor: theme.accent }]}>
          <Text style={[styles.closedText, { color: theme.accent }]}>Restoranti është mbyllur</Text>
        </View>
      ) : null}

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Kërko sipas emrit..."
        placeholderTextColor={theme.textMuted}
        style={[
          styles.search,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            color: theme.text,
          },
        ]}
        autoCorrect={false}
        clearButtonMode="while-editing"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {categories.map(category => {
          const active = selectedCategory === category;
          return (
            <Pressable
              key={category}
              onPress={() => setSelectedCategory(category)}
              accessibilityRole="button"
              accessibilityLabel={`Kategoria ${category}`}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.chip,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: active ? theme.onPrimary : theme.chipText },
                ]}
              >
                {category}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <EkraniListaMeTastiere style={styles.flex}>
      <FlatList
        data={visibleProducts}
        keyExtractor={keyExtractor}
        numColumns={NUM_COLUMNS}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <EmptyState
            icon="restaurant-outline"
            title="Nuk ka produkte në këtë kategori"
            description="Provo një kategori tjetër ose ndrysho kërkimin."
          />
        }
        renderItem={renderProductItem}
      />
      </EkraniListaMeTastiere>

      {itemCount > 0 ? (
        <FloatingCartBar
          itemCount={itemCount}
          totalCents={subtotalCents}
          onPress={() => router.push('/(tabs)/cart')}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  listContent: {
    paddingHorizontal: spacing.screen,
    paddingBottom: 130,
  },
  search: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 15,
    marginBottom: spacing.md,
  },
  chipsRow: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  chip: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  offlineOnly: { flex: 1, padding: spacing.md, gap: spacing.md, justifyContent: 'center' },
  chipText: {
    fontWeight: '700',
    fontSize: 13,
  },
  row: {
    gap: spacing.md,
  },
  gridCell: {
    flex: 1,
    maxWidth: '50%',
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.screen,
    gap: spacing.md,
  },
  closedBanner: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  closedText: {
    fontWeight: '800',
    textAlign: 'center',
    fontSize: 14,
  },
  devLink: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  devLinkText: {
    fontWeight: '700',
    fontSize: 14,
    textAlign: 'center',
  },
});