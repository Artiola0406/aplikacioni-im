import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ComponentProps } from 'react';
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
import { Banner, Skeleton, StateView } from '@/components/ui';
import BaneriOfertes from '@/components/BaneriOfertes';
import FletaKerkohetHyrja from '@/components/FletaKerkohetHyrja';
import ProductCard, { ProductCardSkeleton } from '@/components/ProductCard';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { MINIMUM_ORDER_CENTS, SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { useKerkohetHyrja } from '@/hooks/useKerkohetHyrja';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { CELESI_MENUSE, lexoLokalisht, ruajLokalisht } from '@/lib/ruajtja-lokale';
import { supabase } from '@/lib/supabase';
import { MESAZH_PA_INTERNET } from '@/lib/supabase-errors';
import { useRestorantin } from '@/hooks/use-restorantin';
import { zgjidhBuriminFotoProduktit } from '@/lib/burimi-foto-produktit';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';
import { productListSelect, productRowToMenuItem, type ProductRow } from '@/types/product';

const ALL_CATEGORY = 'Të gjitha';
const NUM_COLUMNS = 2;
/** Vendi që zë shiriti "Shiko shportën" në fund të listës. */
const CART_BAR_SPACE = 80;

type RuleProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
};

function Rule({ icon, label }: RuleProps) {
  const theme = useTheme();
  return (
    <View style={styles.rule}>
      <Ionicons name={icon} size={16} color={theme.textSecondary} />
      <Text style={[styles.ruleText, { color: theme.textSecondary }]}>{label}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const theme = useTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY);
  const [search, setSearch] = useState('');

  const { items, itemCount, subtotalCents, addItem, updateQuantity } = useCart();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();
  const { settings: restaurantSettings, refreshSilently: refreshRestaurant } = useRestorantin();
  const { iKycur, lejohet, fletaEHapur, mbyllFleten } = useKerkohetHyrja();

  const [reloadTick, setReloadTick] = useState(0);

  const retry = useCallback(() => {
    void refreshNetwork();
    setReloadTick(v => v + 1);
  }, [refreshNetwork]);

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

      // Kur rifreskimi dështon, produktet e ngarkuara mbeten në ekran.
      if (dbError) {
        const teRuajtura = await lexoLokalisht<ProductRow[]>(CELESI_MENUSE);
        if (!aktiv) return;
        if (teRuajtura) {
          setProducts(current =>
            current.length > 0 ? current : teRuajtura.map(productRowToMenuItem)
          );
        }
        setError(shpjegoGabiminSupabase(dbError.message));
      } else {
        setProducts((data as ProductRow[]).map(productRowToMenuItem));
        void ruajLokalisht(CELESI_MENUSE, data);
      }
      setLoading(false);
      setRefreshing(false);
    }

    void meMbrojtje(ngarko, {
      onGabim: message => {
        if (aktiv) setError(message);
      },
      onFund: () => {
        if (!aktiv) return;
        setLoading(false);
        setRefreshing(false);
      },
    });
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
    refreshRestaurant();
    setRefreshing(true);
    retry();
  }, [retry, refreshRestaurant]);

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

  const offers = useMemo(
    () =>
      products.filter(
        item =>
          item.isAvailable &&
          item.isOffer &&
          item.offerPriceCents !== null &&
          item.offerPriceCents < item.priceCents
      ),
    [products]
  );

  const quantities = useMemo(
    () => new Map(items.map(item => [item.id, item.quantity])),
    [items]
  );

  const restaurantClosed = restaurantSettings?.is_open === false;
  const searching = search.trim().length > 0;
  const offline = !isConnected || error === MESAZH_PA_INTERNET;
  const showCartBar = iKycur && itemCount > 0;

  const openProduct = useCallback((item: Product) => {
    router.push({ pathname: '/artikull/[id]', params: { id: item.id } });
  }, []);

  const handleAdd = useCallback(
    (item: Product) => {
      if (!item.isAvailable || !isConnected) return;
      if (!lejohet()) return;
      addItem(item, SINGLE_RESTAURANT_ID);
    },
    [addItem, isConnected, lejohet]
  );

  const handleRemove = useCallback(
    (item: Product) => updateQuantity(item.id, -1),
    [updateQuantity]
  );

  const showAll = useCallback(() => {
    setSearch('');
    setSelectedCategory(ALL_CATEGORY);
  }, []);

  const keyExtractor = useCallback((item: Product) => item.id, []);

  const renderProductItem = useCallback(
    ({ item }: { item: Product }) => (
      <View style={styles.gridCell}>
        <ProductCard
          item={item}
          quantity={iKycur ? (quantities.get(item.id) ?? 0) : 0}
          onPress={() => openProduct(item)}
          onAdd={handleAdd}
          onRemove={handleRemove}
          addDisabled={!isConnected}
        />
      </View>
    ),
    [handleAdd, handleRemove, iKycur, isConnected, openProduct, quantities]
  );

  if (loading && products.length === 0) {
    return (
      <View style={[styles.safe, styles.skeleton, { backgroundColor: theme.background }]}>
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Po ngarkohet menyja…</Text>
        <Skeleton style={styles.skeletonSearch} />
        <View style={styles.skeletonChips}>
          {[0, 1, 2, 3].map(i => (
            <Skeleton key={i} style={styles.skeletonChip} />
          ))}
        </View>
        <View style={styles.skeletonGrid}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={styles.skeletonCell}>
              <ProductCardSkeleton />
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (products.length === 0 && (offline || error)) {
    return (
      <ScrollView
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={styles.fullState}
      >
        {offline ? (
          <StateView
            illustration="offline"
            title="Nuk ka internet"
            description="Kontrollo Wi-Fi ose të dhënat mobile, pastaj prek butonin."
            action={{ label: 'Provo përsëri', onPress: retry }}
            secondaryAction={
              iKycur ? { label: 'Shiko shportën', onPress: () => router.navigate('/(tabs)/cart') } : undefined
            }
            footnote={iKycur ? 'Shporta jote ruhet në telefon.' : undefined}
          />
        ) : (
          <StateView
            illustration="gabim"
            title="Menyja nuk u ngarkua"
            description={error ?? undefined}
            action={{ label: 'Provo përsëri', onPress: retry }}
          />
        )}
      </ScrollView>
    );
  }

  const listHeader = (
    <View style={styles.header}>
      {offline ? (
        <Banner
          variant="offline"
          title="Nuk ka internet"
          message="Po shohim menynë e fundit të ngarkuar. Ajo mund të mos jetë e freskët."
          actionLabel="Provo përsëri"
          onAction={retry}
        />
      ) : error ? (
        <Banner variant="error" message={error} actionLabel="Provo përsëri" onAction={retry} />
      ) : null}

      {restaurantClosed ? (
        <Banner variant="warning" title="Restoranti është mbyllur" message="Porositë nuk pranohen tani." />
      ) : null}

      <View style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search-outline" size={20} color={theme.textSecondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Kërko në menu…"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Kërko në menu"
          style={[styles.searchInput, { color: theme.text }]}
          autoCorrect={false}
          returnKeyType="search"
        />
        {search ? (
          <Pressable
            onPress={() => setSearch('')}
            style={styles.clear}
            accessibilityRole="button"
            accessibilityLabel="Pastro kërkimin"
          >
            <Ionicons name="close-circle" size={20} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {!searching ? (
        <>
          {offers.length > 0 ? <BaneriOfertes items={offers} onPress={openProduct} /> : null}
          <View style={styles.rules}>
            <Rule icon="bicycle-outline" label="Dërgesa falas" />
            <Rule icon="bag-outline" label={`Min. ${formatEuro(MINIMUM_ORDER_CENTS)}`} />
            <Rule icon="cash-outline" label="Para në dorë" />
          </View>
        </>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chipsRow}
      >
        {categories.map(category => {
          const active = selectedCategory === category;
          return (
            <Pressable
              key={category}
              onPress={() => setSelectedCategory(category)}
              accessibilityRole="button"
              accessibilityLabel={`Kategoria ${category}`}
              accessibilityState={{ selected: active }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.text : theme.surface,
                  borderColor: active ? theme.text : theme.border,
                },
              ]}
            >
              <Text style={[styles.chipText, { color: active ? theme.background : theme.text }]}>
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
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: showCartBar ? CART_BAR_SPACE : spacing.md },
          ]}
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
            products.length === 0 ? (
              <StateView
                icon="restaurant-outline"
                title="Menyja është bosh"
                description="Ende nuk ka produkte. Provo përsëri më vonë."
                action={{ label: 'Provo përsëri', onPress: retry }}
              />
            ) : (
              <StateView
                illustration="kerkim"
                title={searching ? `Nuk gjetëm “${search.trim()}”` : 'Nuk ka produkte në këtë kategori'}
                description="Provo një emër tjetër ose shiko krejt menynë."
                action={{ label: 'Shfaq krejt menynë', onPress: showAll }}
              />
            )
          }
          renderItem={renderProductItem}
        />

        {showCartBar ? (
          <Pressable
            onPress={() => router.navigate('/(tabs)/cart')}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.cartBar,
              { backgroundColor: theme.primaryStrong, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Text style={[styles.cartCount, { color: theme.onPrimaryStrong, borderColor: theme.onPrimaryStrong }]}>
              {itemCount}
            </Text>
            <Text style={[styles.cartText, { color: theme.onPrimaryStrong }]}>
              Shiko shportën · {formatEuro(subtotalCents)}
            </Text>
          </Pressable>
        ) : null}
      </EkraniListaMeTastiere>

      <FletaKerkohetHyrja visible={fletaEHapur} redirect="/(tabs)/home" onClose={mbyllFleten} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  listContent: {
    paddingHorizontal: spacing.screen,
  },
  header: { gap: spacing.md, paddingBottom: spacing.md },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    borderRadius: radius.medium,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  searchInput: { flex: 1, fontSize: typography.size.body, paddingVertical: spacing.sm },
  clear: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  rules: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.sm },
  rule: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  ruleText: { fontSize: typography.size.caption },
  chipsRow: { gap: spacing.sm },
  chip: {
    borderRadius: radius.round,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipText: { fontSize: typography.size.small, fontWeight: typography.weight.bold },
  row: { gap: spacing.md },
  gridCell: { flex: 1, maxWidth: '50%' },
  cartBar: {
    position: 'absolute',
    left: spacing.screen,
    right: spacing.screen,
    bottom: spacing.sm,
    minHeight: 56,
    borderRadius: radius.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  cartCount: {
    minWidth: 28,
    textAlign: 'center',
    borderWidth: 1,
    borderRadius: radius.small,
    paddingVertical: spacing.xxs,
    fontSize: typography.size.small,
    fontWeight: typography.weight.bold,
  },
  cartText: { flexShrink: 1, fontSize: typography.size.body, fontWeight: typography.weight.bold },
  fullState: { flexGrow: 1, justifyContent: 'center', padding: spacing.md },
  skeleton: { paddingHorizontal: spacing.screen, gap: spacing.md, overflow: 'hidden' },
  loadingText: { textAlign: 'center', fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  skeletonSearch: { height: 52, borderRadius: radius.medium },
  skeletonChips: { flexDirection: 'row', gap: spacing.sm },
  skeletonChip: { width: 76, height: 44, borderRadius: radius.round },
  skeletonGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md },
  skeletonCell: { width: '47%', flexGrow: 1 },
});
