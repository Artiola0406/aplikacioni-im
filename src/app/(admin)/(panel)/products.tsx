import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/build/layouts/Tabs';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Badge,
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
import { deleteProduct, listAdminProducts, listProductCategories } from '@/lib/products';
import type { Product } from '@/types';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';

const ALL_CATEGORIES = 'Të gjitha';

const FAB_EXTRA_HEIGHT = 52;

export default function AdminProductsScreen() {
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const fabBottom = spacing.md + tabBarHeight;
  const listBottomPadding = fabBottom + FAB_EXTRA_HEIGHT + spacing.md;
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(ALL_CATEGORIES);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError(null);

    const [productsResult, categoriesResult] = await Promise.all([
      listAdminProducts(),
      listProductCategories(),
    ]);

    if (!productsResult.ok) {
      setError(productsResult.message);
      setProducts([]);
    } else {
      setProducts(productsResult.items);
    }

    if (categoriesResult.ok) {
      setCategories(categoriesResult.categories);
    }

    setLoading(false);
    setRefreshing(false);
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

  const confirmDelete = (item: Product) => {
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
          void (async () => {
            const result = await deleteProduct(item.id);
            if (!result.ok) {
              Alert.alert('Nuk u fshi', result.message);
              return;
            }
            void load({ silent: true });
          })();
        },
      },
    ]);
  };

  const filterChips = [ALL_CATEGORIES, ...categories];

  const openAddProduct = () => {
    if (!isConnected) {
      Alert.alert('Pa internet', OFFLINE_ACTION_HINT);
      return;
    }
    router.push('/(admin)/shto-produkt');
  };

  const addProductFab = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Shto produkt"
      accessibilityState={{ disabled: !isConnected }}
      onPress={openAddProduct}
      disabled={!isConnected}
      style={({ pressed }) => [
        styles.fab,
        shadows.medium,
        {
          backgroundColor: theme.primary,
          opacity: !isConnected ? 0.45 : pressed ? 0.9 : 1,
          bottom: fabBottom,
          marginBottom: insets.bottom > 0 ? 0 : spacing.xs,
        },
      ]}
    >
      <Ionicons name="add" size={24} color={theme.onPrimary} />
      <Text style={[styles.fabLabel, { color: theme.onPrimary }]}>Shto produkt</Text>
    </Pressable>
  );

  if (loading && products.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <LoadingState label="Po ngarkohen produktet..." />
        {addProductFab}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.bannerWrap}>
        <OfflineBanner />
      </View>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Kërko sipas emrit..."
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.search,
          { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
        ]}
      />

      <FlatList
        horizontal
        data={filterChips}
        keyExtractor={item => item}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        renderItem={({ item }) => {
          const active = categoryFilter === item;
          return (
            <Pressable
              onPress={() => setCategoryFilter(item)}
              accessibilityRole="button"
              accessibilityLabel={`Filtro ${item}`}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.surfaceMuted,
                },
              ]}
            >
              <Text style={{ color: active ? theme.onPrimary : theme.text, fontWeight: typography.weight.bold }}>
                {item}
              </Text>
            </Pressable>
          );
        }}
      />

      <FlatList
        data={visible}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: listBottomPadding }]}
        style={styles.listFlex}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />
        }
        ListEmptyComponent={
          error ? (
            <ErrorState message={error} onRetry={() => void load()} />
          ) : (
            <EmptyState title="Nuk ka produkte" description="Shto produktin e parë nga skeda Shto." />
          )
        }
        renderItem={({ item }) => {
          const effective = effectivePriceCents(item);
          const showOffer = item.isOffer && item.offerPriceCents !== null;
          return (
            <Card style={styles.productCard}>
              <FotoProdukti
                variant="karte"
                emriProduktit={item.name}
                imageUrl={item.imageUrl}
                style={styles.cardImage}
              />
              <View style={styles.rowBody}>
                <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={[styles.meta, { color: theme.textSecondary }]}>{item.category}</Text>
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
                <View style={styles.badges}>
                  {showOffer ? <Badge label="Ofertë" tone="primary" /> : null}
                  {!item.isAvailable ? <Badge label="Jo i disponueshëm" tone="warning" /> : null}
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
                    disabled={!isConnected}
                    accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
                    style={styles.actionBtn}
                  />
                </View>
              </View>
            </Card>
          );
        }}
      />
      {addProductFab}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bannerWrap: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  search: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.medium,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: typography.size.body,
  },
  chips: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  chip: {
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  list: { padding: spacing.md, gap: spacing.sm },
  listFlex: { flex: 1 },
  fab: {
    position: 'absolute',
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.round,
  },
  fabLabel: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
  },
  productCard: { gap: spacing.sm, marginBottom: spacing.sm },
  cardImage: { width: '100%' },
  rowBody: { gap: spacing.xs },
  name: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.bold,
    minHeight: 40,
  },
  meta: { fontSize: typography.size.small },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  oldPrice: { textDecorationLine: 'line-through', fontSize: typography.size.small },
  price: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  actionBtn: { flex: 1 },
});