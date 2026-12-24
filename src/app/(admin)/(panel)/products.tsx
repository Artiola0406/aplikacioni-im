import { router, useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { EkraniListaMeTastiere } from '@/components/EkraniMeTastiere';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  OfflineBanner,
  OFFLINE_ACTION_HINT,
} from '@/components/ui';
import FotoProdukti from '@/components/FotoProdukti';
import { useNetworkState } from '@/hooks/use-network-state';
import { effectivePriceCents, formatEuro } from '@/lib';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import {
  deleteProduct,
  listAdminProducts,
  listProductCategories,
  productToUpsertInput,
  updateProduct,
} from '@/lib/products';
import type { Product } from '@/types';
import { radius, shadows, spacing, typography, useAppTheme } from '@/theme';

const ALL_CATEGORIES = 'Të gjitha';
const CHIP_HEIGHT = 40;

export default function AdminProductsScreen() {
  const theme = useAppTheme();
  const { isConnected } = useNetworkState();
  const tabBarHeight = useBottomTabBarHeight();
  const listBottomPadding = tabBarHeight + spacing.lg;

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(ALL_CATEGORIES);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError(null);

    await meMbrojtje(
      async () => {
        const [productsResult, categoriesResult] = await Promise.all([
          listAdminProducts(),
          listProductCategories(),
        ]);

        if (!productsResult.ok) {
          setError(productsResult.message);
          setProducts([]);
        } else {
          setProducts(productsResult.items);
          setError(null);
        }

        if (categoriesResult.ok) {
          setCategories(categoriesResult.categories);
        }
      },
      {
        onGabim: setError,
        onFund: () => {
          setLoading(false);
          setRefreshing(false);
        },
      }
    );
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load({ silent: true });
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(item => {
      const matchesCategory =
        categoryFilter === ALL_CATEGORIES || item.category === categoryFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [categoryFilter, products, search]);

  const openAddProduct = useCallback(() => {
    if (!isConnected) {
      Alert.alert('Pa internet', OFFLINE_ACTION_HINT);
      return;
    }
    router.push('/(admin)/shto-produkt');
  }, [isConnected]);

  const confirmDelete = useCallback(
    (item: Product) => {
      if (!isConnected) {
        Alert.alert('Pa internet', OFFLINE_ACTION_HINT);
        return;
      }
      Alert.alert('Fshi produktin', `Dëshiron ta fshish «${item.name}»?`, [
        { text: 'Anulo', style: 'cancel' },
        {
          text: 'Fshi',
          style: 'destructive',
          onPress: () => {
            setDeletingId(item.id);
            void meMbrojtje(
              async () => {
                const result = await deleteProduct(item.id);
                if (!result.ok) {
                  Alert.alert('Nuk u fshi', result.message);
                  return;
                }
                await load({ silent: true });
              },
              { onGabim: message => Alert.alert('Nuk u fshi', message), onFund: () => setDeletingId(null) }
            );
          },
        },
      ]);
    },
    [isConnected, load]
  );

  const toggleAvailability = useCallback(
    async (item: Product, next: boolean) => {
      if (!isConnected) {
        Alert.alert('Pa internet', OFFLINE_ACTION_HINT);
        return;
      }
      setTogglingId(item.id);
      await meMbrojtje(
        async () => {
          const input = productToUpsertInput({ ...item, isAvailable: next });
          const result = await updateProduct(item.id, input);
          if (!result.ok) {
            Alert.alert('Nuk u përditësua', result.message);
            return;
          }
          await load({ silent: true });
        },
        { onGabim: message => Alert.alert('Nuk u përditësua', message), onFund: () => setTogglingId(null) }
      );
    },
    [isConnected, load]
  );

  const filterChips = useMemo(() => [ALL_CATEGORIES, ...categories], [categories]);

  const addProductFooter = (
    <View style={styles.footerWrap}>
      <Button
        title="Shto produkt"
        onPress={openAddProduct}
        disabled={!isConnected}
        accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
        style={styles.footerButton}
      />
    </View>
  );

  const listHeader = (
    <View style={styles.headerBlock}>
      <OfflineBanner />
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Kërko sipas emrit..."
        placeholderTextColor={theme.textSecondary}
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={[
          styles.search,
          { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
        ]}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.chipsContent}
      >
        {filterChips.map(item => {
          const active = categoryFilter === item;
          return (
            <Pressable
              key={item}
              onPress={() => setCategoryFilter(item)}
              accessibilityRole="button"
              accessibilityLabel={`Filtro ${item}`}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.chip,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.chipText,
                  { color: active ? theme.onPrimary : theme.chipText },
                ]}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => {
      const effective = effectivePriceCents(item);
      const showOffer = item.isOffer && item.offerPriceCents !== null;
      const unavailable = !item.isAvailable;

      return (
        <Card
          style={[
            styles.productCard,
            shadows.small,
            { backgroundColor: theme.surface, borderColor: theme.border, opacity: unavailable ? 0.72 : 1 },
          ]}
        >
          <View style={styles.imageWrap}>
            <FotoProdukti
              variant="karte"
              madhesiaFoto="thumb"
              recyclingKey={item.id}
              emriProduktit={item.name}
              imageUrl={item.imageUrl}
              style={styles.cardImage}
            />
            {showOffer ? (
              <View style={[styles.offerBadge, { backgroundColor: theme.primary }]}>
                <Text style={[styles.offerBadgeText, { color: theme.onPrimary }]}>Ofertë</Text>
              </View>
            ) : null}
            {unavailable ? (
              <View style={[styles.unavailableBadge, { backgroundColor: theme.textSecondary }]}>
                <Text style={[styles.unavailableBadgeText, { color: theme.onPrimary }]}>
                  Jo i disponueshëm
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={[styles.name, { color: theme.text }]} numberOfLines={2} ellipsizeMode="tail">
            {item.name}
          </Text>
          <Text style={[styles.meta, { color: theme.textSecondary }]} numberOfLines={1}>
            {item.category}
          </Text>

          <View style={styles.priceRow}>
            {showOffer ? (
              <Text style={[styles.oldPrice, { color: theme.textSecondary }]}>
                {formatEuro(item.priceCents)}
              </Text>
            ) : null}
            <Text style={[styles.price, { color: showOffer ? theme.primary : theme.text }]}>
              {formatEuro(effective)}
            </Text>
          </View>

          <View style={styles.availabilityRow}>
            <Text style={[styles.availabilityLabel, { color: theme.text }]}>
              I disponueshëm
            </Text>
            <Switch
              value={item.isAvailable}
              disabled={!isConnected || togglingId === item.id}
              onValueChange={value => void toggleAvailability(item, value)}
              trackColor={{ false: theme.surfaceMuted, true: theme.primarySurface }}
              thumbColor={item.isAvailable ? theme.primary : theme.textSecondary}
            />
          </View>

          <View style={styles.actions}>
            <Button
              title="Ndrysho"
              variant="secondary"
              onPress={() =>
                router.push({ pathname: '/(admin)/ndrysho-produkt/[id]', params: { id: item.id } })
              }
              style={styles.actionBtn}
            />
            <Button
              title="Fshi"
              variant="danger"
              onPress={() => confirmDelete(item)}
              loading={deletingId === item.id}
              disabled={!isConnected || deletingId !== null}
              accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
              style={styles.actionBtn}
            />
          </View>
        </Card>
      );
    },
    [
      confirmDelete,
      deletingId,
      isConnected,
      theme,
      toggleAvailability,
      togglingId,
    ]
  );

  const listEmptyComponent = useMemo(() => {
    if (error && products.length === 0) {
      return <ErrorState message={error} onRetry={() => void load()} />;
    }
    if (products.length === 0) {
      return (
        <EmptyState
          icon="restaurant-outline"
          title="Nuk ka produkte ende"
          description="Shto produktin e parë që klientët ta shohin në menu."
          buttonText="Shto produkt"
          onPress={openAddProduct}
        />
      );
    }
    return (
      <EmptyState
        icon="search-outline"
        title="Nuk u gjet asnjë produkt"
        description="Ndrysho kërkimin ose zgjidh një kategori tjetër."
      />
    );
  }, [error, load, openAddProduct, products.length]);

  if (loading && products.length === 0 && !error) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohen produktet..." />
      </View>
    );
  }

  return (
    <EkraniListaMeTastiere style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        data={visible}
        keyExtractor={item => item.id}
        renderItem={renderProduct}
        ListHeaderComponent={listHeader}
        ListFooterComponent={addProductFooter}
        ListEmptyComponent={visible.length === 0 ? listEmptyComponent : undefined}
        contentContainerStyle={[
          styles.listContent,
          visible.length === 0 ? styles.listContentEmpty : null,
          { paddingBottom: listBottomPadding + spacing.xxl },
        ]}
        automaticallyAdjustKeyboardInsets
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </EkraniListaMeTastiere>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerBlock: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  search: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.size.body,
    minHeight: 44,
  },
  chipsScroll: {
    flexGrow: 0,
    maxHeight: CHIP_HEIGHT + spacing.sm,
  },
  chipsContent: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    height: CHIP_HEIGHT,
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 220,
  },
  chipText: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.bold,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  productCard: {
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.xs,
  },
  imageWrap: {
    width: '100%',
    borderRadius: radius.medium,
    overflow: 'hidden',
  },
  cardImage: { width: '100%' },
  offerBadge: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    borderRadius: radius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  offerBadgeText: {
    fontSize: typography.size.caption,
    fontWeight: typography.weight.bold,
  },
  unavailableBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    borderRadius: radius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    maxWidth: '70%',
  },
  unavailableBadgeText: {
    fontSize: typography.size.caption,
    fontWeight: typography.weight.semibold,
  },
  name: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
    lineHeight: 20,
  },
  meta: {
    fontSize: typography.size.small,
    fontWeight: typography.weight.semibold,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  oldPrice: {
    textDecorationLine: 'line-through',
    fontSize: typography.size.small,
    fontWeight: typography.weight.semibold,
  },
  price: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  availabilityLabel: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.semibold,
    flex: 1,
    paddingRight: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: { flex: 1, minWidth: 0 },
  footerWrap: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  footerButton: {
    width: '100%',
    alignSelf: 'stretch',
  },
});