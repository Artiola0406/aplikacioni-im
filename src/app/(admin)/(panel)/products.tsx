import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
  Badge,
  Banner,
  Button,
  Card,
  LoadingState,
  OfflineBanner,
  OFFLINE_ACTION_HINT,
  StateView,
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
import { radius, spacing, typography, useAppTheme } from '@/theme';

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

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Produktet</Text>
        <Button
          title="Shto produkt"
          icon="add"
          size="sm"
          onPress={openAddProduct}
          disabled={!isConnected}
          accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
        />
      </View>
      <OfflineBanner />
      {error && products.length > 0 ? (
        <Banner variant="error" message={error} actionLabel="Provo përsëri" onAction={() => void load()} />
      ) : null}
      <View style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search" size={20} color={theme.textSecondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Kërko produkt…"
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel="Kërko produkt"
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>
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
                  backgroundColor: active ? theme.primaryStrong : theme.chip,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.chipText,
                  { color: active ? theme.onPrimaryStrong : theme.chipText },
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

  const openEditProduct = useCallback((item: Product) => {
    router.push({ pathname: '/(admin)/ndrysho-produkt/[id]', params: { id: item.id } });
  }, []);

  const openMenu = useCallback(
    (item: Product) => {
      Alert.alert(item.name, undefined, [
        { text: 'Anulo', style: 'cancel' },
        { text: 'Ndrysho', onPress: () => openEditProduct(item) },
        { text: 'Fshi', style: 'destructive', onPress: () => confirmDelete(item) },
      ]);
    },
    [confirmDelete, openEditProduct]
  );

  const renderProduct = useCallback(
    ({ item }: { item: Product }) => {
      const showOffer = item.isOffer && item.offerPriceCents !== null;

      return (
        <Card style={styles.productCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ndrysho ${item.name}`}
            onPress={() => openEditProduct(item)}
            style={styles.productMain}
          >
            <FotoProdukti
              variant="miniature"
              madhesiaFoto="thumb"
              recyclingKey={item.id}
              emriProduktit={item.name}
              imageUrl={item.imageUrl}
              iconSize={28}
            />
            <View style={styles.productText}>
              <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
                {item.name}
              </Text>
              <Text style={[styles.meta, { color: theme.textSecondary }]}>
                {item.category} ·{' '}
                {showOffer ? <Text style={styles.oldPrice}>{formatEuro(item.priceCents)} </Text> : null}
                <Text style={[styles.price, { color: showOffer ? theme.primaryStrong : theme.text }]}>
                  {formatEuro(effectivePriceCents(item))}
                </Text>
              </Text>
              <Badge
                label={item.isAvailable ? 'Në dispozicion' : 'Nuk ka'}
                tone={item.isAvailable ? 'success' : 'warning'}
              />
            </View>
          </Pressable>
          <Switch
            value={item.isAvailable}
            disabled={!isConnected || togglingId === item.id}
            onValueChange={value => void toggleAvailability(item, value)}
            trackColor={{ false: theme.border, true: theme.success }}
            thumbColor={theme.onPrimary}
            accessibilityLabel={`Disponueshmëria e ${item.name}`}
          />
          {deletingId === item.id ? (
            <View style={styles.menuBtn}>
              <ActivityIndicator color={theme.primaryStrong} />
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Veprime për ${item.name}`}
              onPress={() => openMenu(item)}
              disabled={deletingId !== null}
              style={styles.menuBtn}
            >
              <Ionicons name="ellipsis-vertical" size={20} color={theme.textSecondary} />
            </Pressable>
          )}
        </Card>
      );
    },
    [deletingId, isConnected, openEditProduct, openMenu, theme, toggleAvailability, togglingId]
  );

  const listEmptyComponent = useMemo(() => {
    if (error && products.length === 0) {
      return (
        <StateView
          illustration={isConnected ? 'gabim' : 'offline'}
          title={isConnected ? 'Produktet nuk u ngarkuan' : 'Nuk ka internet'}
          description={error}
          action={{ label: 'Provo përsëri', onPress: () => void load() }}
        />
      );
    }
    if (products.length === 0) {
      return (
        <StateView
          icon="restaurant-outline"
          title="Nuk ka produkte ende"
          description="Shto produktin e parë që klientët ta shohin në menu."
          action={{ label: 'Shto produkt', onPress: openAddProduct }}
        />
      );
    }
    return (
      <StateView
        illustration="kerkim"
        title="Nuk u gjet asnjë produkt"
        description="Ndrysho kërkimin ose zgjidh një kategori tjetër."
        action={{
          label: 'Pastro kërkimin',
          onPress: () => {
            setSearch('');
            setCategoryFilter(ALL_CATEGORIES);
          },
        }}
      />
    );
  }, [error, isConnected, load, openAddProduct, products.length]);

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
  headerBlock: { gap: spacing.sm, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  title: { flexShrink: 1, fontSize: typography.size.title, fontWeight: typography.weight.extraBold },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  searchInput: { flex: 1, fontSize: typography.size.body, paddingVertical: spacing.sm },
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
  listContent: { paddingHorizontal: spacing.md, gap: spacing.sm },
  listContentEmpty: { flexGrow: 1 },
  productCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, padding: spacing.sm },
  productMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  productText: { flex: 1, gap: spacing.xxs },
  name: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
  meta: { fontSize: typography.size.small },
  oldPrice: { textDecorationLine: 'line-through' },
  price: { fontWeight: typography.weight.bold },
  menuBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
