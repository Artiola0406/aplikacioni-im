import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  OfflineBanner,
  OFFLINE_ACTION_HINT,
  ProductImage,
} from '@/components/ui';
import { SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import { supabase } from '@/lib/supabase';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';
import { productListSelect, productRowToMenuItem, type ProductRow } from '@/types/product';

function offerDiscountPercent(priceCents: number, offerPriceCents: number | null): number | null {
  if (offerPriceCents === null || priceCents <= 0 || offerPriceCents >= priceCents) {
    return null;
  }
  return Math.round(((priceCents - offerPriceCents) / priceCents) * 100);
}

function OfferCardSkeleton() {
  const theme = useTheme();
  return (
    <Card style={styles.offerCard}>
      <View style={[styles.skeletonImage, { backgroundColor: theme.surfaceMuted }]} />
      <View style={[styles.skeletonLine, { backgroundColor: theme.surfaceMuted, width: '70%' }]} />
      <View style={[styles.skeletonLine, { backgroundColor: theme.primarySurface, width: '45%' }]} />
    </Card>
  );
}

type OfferCardProps = {
  item: Product;
  onOpen: () => void;
  onAdd: () => void;
  actionsDisabled: boolean;
};

function OfferCard({ item, onOpen, onAdd, actionsDisabled }: OfferCardProps) {
  const theme = useTheme();
  const offerCents = item.offerPriceCents;
  const discount =
    offerCents !== null ? offerDiscountPercent(item.priceCents, offerCents) : null;

  return (
    <Pressable onPress={onOpen} style={({ pressed }) => (pressed ? styles.cardPressed : null)}>
      <Card style={styles.offerCard}>
        <View style={styles.imageWrap}>
          <ProductImage
            imageUrl={item.imageUrl}
            style={styles.offerImage}
            iconSize={42}
          />
          {discount !== null && discount > 0 ? (
            <Badge label={`-${discount}%`} tone="danger" style={styles.discountBadge} />
          ) : null}
        </View>

        <Text style={[styles.offerName, { color: theme.text }]} numberOfLines={2}>
          {item.name}
        </Text>

        <View style={styles.priceRow}>
          {offerCents !== null ? (
            <Text style={[styles.oldPrice, { color: theme.textSecondary }]}>
              {formatEuro(item.priceCents)}
            </Text>
          ) : null}
          <Text style={[styles.newPrice, { color: theme.primary }]}>
            {formatEuro(offerCents ?? item.priceCents)}
          </Text>
        </View>

        <Button
          title="Shto në shportë"
          onPress={onAdd}
          disabled={actionsDisabled}
          accessibilityHint={actionsDisabled ? OFFLINE_ACTION_HINT : undefined}
          style={styles.addButton}
        />
      </Card>
    </Pressable>
  );
}

export default function OffersScreen() {
  const theme = useTheme();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();
  const { addItem } = useCart();

  const [offers, setOffers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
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
        .eq('is_offer', true)
        .eq('is_available', true)
        .order('name', { ascending: true });

      if (!aktiv) return;

      if (dbError) {
        setError(shpjegoGabiminSupabase(dbError.message));
        setOffers([]);
      } else {
        const items = (data as ProductRow[])
          .map(productRowToMenuItem)
          .filter(
            item =>
              item.isOffer &&
              item.offerPriceCents !== null &&
              item.offerPriceCents < item.priceCents
          );
        setOffers(items);
      }
      setLoading(false);
      setRefreshing(false);
    }

    void ngarko();
    return () => {
      aktiv = false;
    };
  }, [reloadTick]);

  const onRefresh = useCallback(() => {
    refreshNetwork();
    setRefreshing(true);
    setReloadTick(v => v + 1);
  }, [refreshNetwork]);

  const handleAdd = (item: Product) => {
    if (!isConnected) return;
    addItem(item, SINGLE_RESTAURANT_ID);
  };

  const openProduct = (item: Product) => {
    router.push({ pathname: '/artikull/[id]', params: { id: item.id } });
  };

  if (!isConnected && !loading && offers.length === 0) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Ofertat e ditës</Text>
        </View>
        <View style={styles.offlineOnly}>
          <OfflineBanner forceShow />
          <ErrorState
            title="Nuk ka lidhje me internetin"
            message="Kontrollo rrjetin dhe provo përsëri."
            onRetry={() => {
              refreshNetwork();
              refetch();
            }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const listHeader = (
    <View style={styles.header}>
      <Text style={[styles.headerTitle, { color: theme.text }]}>Ofertat e ditës</Text>
      <OfflineBanner />
    </View>
  );

  const listEmpty = () => {
    if (loading && offers.length === 0) {
      return (
        <View style={styles.skeletonList}>
          <OfferCardSkeleton />
          <OfferCardSkeleton />
        </View>
      );
    }
    if (error && offers.length === 0) {
      return <ErrorState message={error} onRetry={refetch} />;
    }
    return (
      <EmptyState
        icon="pricetag-outline"
        title="Nuk ka oferta tani, kthehu më vonë"
      />
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <FlatList
        data={offers}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        renderItem={({ item }) => (
          <OfferCard
            item={item}
            onOpen={() => openProduct(item)}
            onAdd={() => handleAdd(item)}
            actionsDisabled={!isConnected}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: 120,
    flexGrow: 1,
  },
  header: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  headerTitle: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
  },
  offlineOnly: { flex: 1, padding: spacing.md, gap: spacing.md, justifyContent: 'center' },
  offerCard: {
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  cardPressed: { opacity: 0.96 },
  imageWrap: { position: 'relative' },
  offerImage: {
    width: '100%',
    height: 200,
    borderRadius: radius.medium,
  },
  discountBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
  },
  offerName: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  oldPrice: {
    fontSize: typography.size.body,
    textDecorationLine: 'line-through',
    fontWeight: typography.weight.medium,
  },
  newPrice: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
  },
  addButton: { marginTop: spacing.xs },
  skeletonList: { gap: spacing.md, paddingTop: spacing.sm },
  skeletonImage: {
    width: '100%',
    height: 200,
    borderRadius: radius.medium,
  },
  skeletonLine: {
    height: 14,
    borderRadius: radius.small,
  },
});