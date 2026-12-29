import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import {
  Badge,
  Banner,
  Card,
  OFFLINE_ACTION_HINT,
  Skeleton,
  StateView,
} from '@/components/ui';
import FletaKerkohetHyrja from '@/components/FletaKerkohetHyrja';
import FotoProdukti from '@/components/FotoProdukti';
import { SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { useKerkohetHyrja } from '@/hooks/useKerkohetHyrja';
import { useNetworkState } from '@/hooks/use-network-state';
import { formatEuro } from '@/lib';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { CELESI_MENUSE, lexoLokalisht } from '@/lib/ruajtja-lokale';
import { supabase } from '@/lib/supabase';
import { MESAZH_PA_INTERNET } from '@/lib/supabase-errors';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';
import { productListSelect, productRowToMenuItem, type ProductRow } from '@/types/product';

function OfferCardSkeleton() {
  return (
    <Card style={styles.offerCard}>
      <Skeleton style={styles.skeletonImage} />
      <View style={styles.body}>
        <View style={styles.bodyText}>
          <Skeleton style={styles.skeletonName} />
          <Skeleton style={styles.skeletonPrice} />
        </View>
        <Skeleton style={styles.addButton} />
      </View>
    </Card>
  );
}

type OfferCardProps = {
  item: Product;
  onOpen: () => void;
  onAdd: () => void;
  actionsDisabled: boolean;
};

const OfferCard = memo(function OfferCard({ item, onOpen, onAdd, actionsDisabled }: OfferCardProps) {
  const theme = useTheme();
  const offerCents = item.offerPriceCents ?? item.priceCents;

  return (
    <Pressable accessibilityRole="button" onPress={onOpen} style={({ pressed }) => (pressed ? styles.cardPressed : null)}>
      <Card style={styles.offerCard}>
        <View>
          <FotoProdukti
            variant="karte"
            madhesiaFoto="full"
            recyclingKey={item.id}
            emriProduktit={item.name}
            imageUrl={item.imageUrl}
            iconSize={42}
            style={styles.image}
          />
          <Badge
            label={`Kurse ${formatEuro(item.priceCents - offerCents)}`}
            tone="danger"
            style={styles.savingBadge}
          />
        </View>

        <View style={styles.body}>
          <View style={styles.bodyText}>
            <Text style={[styles.offerName, { color: theme.text }]} numberOfLines={2}>
              {item.name}
            </Text>
            {item.description ? (
              <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={1}>
                {item.description}
              </Text>
            ) : null}
            <View style={styles.priceRow}>
              <Text style={[styles.newPrice, { color: theme.primaryStrong }]}>{formatEuro(offerCents)}</Text>
              <Text style={[styles.oldPrice, { color: theme.textSecondary }]}>
                {formatEuro(item.priceCents)}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={onAdd}
            disabled={actionsDisabled}
            style={[
              styles.addButton,
              { backgroundColor: theme.primaryStrong, opacity: actionsDisabled ? 0.45 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Shto ${item.name} në shportë`}
            accessibilityHint={actionsDisabled ? OFFLINE_ACTION_HINT : undefined}
            accessibilityState={{ disabled: actionsDisabled }}
          >
            <Ionicons name="add" size={26} color={theme.onPrimaryStrong} />
          </Pressable>
        </View>
      </Card>
    </Pressable>
  );
});

export default function OffersScreen() {
  const theme = useTheme();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();
  const { addItem } = useCart();
  const { lejohet, fletaEHapur, mbyllFleten } = useKerkohetHyrja();

  const [offers, setOffers] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        .eq('is_offer', true)
        .eq('is_available', true)
        .order('name', { ascending: true });

      if (!aktiv) return;

      // Kur rifreskimi dështon, ofertat e ngarkuara mbeten në ekran.
      const vetemOfertat = (rows: ProductRow[]) =>
        rows
          .map(productRowToMenuItem)
          .filter(
            item =>
              item.isAvailable &&
              item.isOffer &&
              item.offerPriceCents !== null &&
              item.offerPriceCents < item.priceCents
          );

      if (dbError) {
        const teRuajtura = await lexoLokalisht<ProductRow[]>(CELESI_MENUSE);
        if (!aktiv) return;
        if (teRuajtura) {
          setOffers(current => (current.length > 0 ? current : vetemOfertat(teRuajtura)));
        }
        setError(shpjegoGabiminSupabase(dbError.message));
      } else {
        setOffers(vetemOfertat(data as ProductRow[]));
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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    retry();
  }, [retry]);

  const openProduct = useCallback((item: Product) => {
    router.push({ pathname: '/artikull/[id]', params: { id: item.id } });
  }, []);

  const handleAddOffer = useCallback(
    (item: Product) => {
      if (!isConnected) return;
      if (!lejohet()) return;
      addItem(item, SINGLE_RESTAURANT_ID);
    },
    [addItem, isConnected, lejohet]
  );

  const keyExtractor = useCallback((item: Product) => item.id, []);

  const renderOfferItem = useCallback(
    ({ item }: { item: Product }) => (
      <OfferCard
        item={item}
        onOpen={() => openProduct(item)}
        onAdd={() => handleAddOffer(item)}
        actionsDisabled={!isConnected}
      />
    ),
    [handleAddOffer, isConnected, openProduct]
  );

  const offline = !isConnected || error === MESAZH_PA_INTERNET;

  const listHeader = (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={[styles.headerTitle, { color: theme.text }]}>
        Ofertat e ditës
      </Text>
      {offers.length > 0 && offline ? (
        <Banner
          variant="warning"
          title="Nuk ka internet"
          message="Po shohim ofertat e fundit të ngarkuara. Ato mund të mos jenë të freskëta."
          actionLabel="Provo përsëri"
          onAction={retry}
        />
      ) : offers.length > 0 && error ? (
        <Banner variant="error" message={error} actionLabel="Provo përsëri" onAction={retry} />
      ) : null}
    </View>
  );

  const listEmpty = () => {
    if (loading) {
      return (
        <View>
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>Po ngarkohen ofertat…</Text>
          <OfferCardSkeleton />
          <OfferCardSkeleton />
        </View>
      );
    }
    if (offline) {
      return (
        <StateView
          illustration="offline"
          title="Nuk ka internet"
          description="Kontrollo Wi-Fi ose të dhënat mobile, pastaj prek butonin."
          action={{ label: 'Provo përsëri', onPress: retry }}
        />
      );
    }
    if (error) {
      return (
        <StateView
          illustration="gabim"
          title="Ofertat nuk u ngarkuan"
          description={error}
          action={{ label: 'Provo përsëri', onPress: retry }}
        />
      );
    }
    return (
      <StateView
        illustration="pa-oferta"
        title="Sot s'ka oferta"
        description="Kthehu më vonë ose zgjidh diçka nga menyja."
        action={{ label: 'Shko te menyja', onPress: () => router.navigate('/(tabs)/home') }}
      />
    );
  };

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <FlatList
        data={offers}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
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
        renderItem={renderOfferItem}
      />
      <FletaKerkohetHyrja visible={fletaEHapur} redirect="/(tabs)/offers" onClose={mbyllFleten} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    flexGrow: 1,
  },
  header: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  headerTitle: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.extraBold,
  },
  offerCard: {
    marginBottom: spacing.md,
    padding: 0,
  },
  cardPressed: { transform: [{ scale: 0.98 }] },
  image: {
    aspectRatio: 2,
    borderRadius: 0,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  savingBadge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
  },
  body: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  bodyText: { flex: 1, gap: spacing.xs },
  offerName: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.extraBold,
  },
  description: { fontSize: typography.size.small },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  oldPrice: {
    fontSize: typography.size.small,
    textDecorationLine: 'line-through',
  },
  newPrice: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.extraBold,
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    textAlign: 'center',
    fontSize: typography.size.small,
    fontWeight: typography.weight.semibold,
    marginBottom: spacing.sm,
  },
  skeletonImage: {
    width: '100%',
    aspectRatio: 2,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  skeletonName: { height: 16, width: '70%' },
  skeletonPrice: { height: 16, width: '40%' },
});
