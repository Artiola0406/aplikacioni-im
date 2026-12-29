import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import EkraniMeTastiere from '@/components/EkraniMeTastiere';
import FletaKerkohetHyrja from '@/components/FletaKerkohetHyrja';
import { shfaqToastShporte } from '@/components/ShportaToast';
import {
  Badge,
  Banner,
  Button,
  Input,
  OFFLINE_ACTION_HINT,
  QuantityStepper,
  Skeleton,
  StateView,
} from '@/components/ui';
import FotoProdukti from '@/components/FotoProdukti';
import { SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { MAX_ITEM_QUANTITY, useCart } from '@/context/cart-context';
import { useKerkohetHyrja } from '@/hooks/useKerkohetHyrja';
import { useNetworkState } from '@/hooks/use-network-state';
import { effectivePriceCents, formatEuro } from '@/lib';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { CELESI_MENUSE, lexoLokalisht } from '@/lib/ruajtja-lokale';
import { supabase } from '@/lib/supabase';
import { MESAZH_PA_INTERNET } from '@/lib/supabase-errors';
import { useStackScreenOptions } from '@/navigation/useStackScreenOptions';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';
import { productListSelect, productRowToMenuItem, type ProductRow } from '@/types/product';

const MIN_QTY = 1;
const MAX_NOTE_LENGTH = 200;
const PRODUKTI_NUK_U_GJET = 'Produkti nuk u gjet.';

function kthehu() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/home');
}

export default function DetajetProduktit() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const stackScreenOptions = useStackScreenOptions();
  const { isConnected, refresh: refreshNetwork } = useNetworkState();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addItem, items, updateQuantity, setItemNote } = useCart();
  const { sesioniPoNgarkohet, lejohet, fletaEHapur, mbyllFleten } = useKerkohetHyrja();
  const [produkt, setProdukt] = useState<Product | null>(null);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(MIN_QTY);
  const [note, setNote] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let aktiv = true;

    async function ngarko() {
      if (!id) {
        setGabimi(PRODUKTI_NUK_U_GJET);
        setDukeNgarkuar(false);
        return;
      }

      setDukeNgarkuar(true);
      setGabimi(null);
      const { data, error } = await supabase
        .from('products')
        .select(productListSelect)
        .eq('id', id)
        .maybeSingle();

      if (!aktiv) return;

      if (error) {
        const teRuajtura = await lexoLokalisht<ProductRow[]>(CELESI_MENUSE);
        if (!aktiv) return;
        const rreshti = teRuajtura?.find(row => row.id === id);
        if (rreshti) setProdukt(productRowToMenuItem(rreshti));
        setGabimi(shpjegoGabiminSupabase(error.message));
      } else if (!data) {
        setGabimi(PRODUKTI_NUK_U_GJET);
        setProdukt(null);
      } else {
        setProdukt(productRowToMenuItem(data as ProductRow));
      }
      setDukeNgarkuar(false);
    }

    void meMbrojtje(ngarko, {
      onGabim: message => {
        if (aktiv) setGabimi(message);
      },
      onFund: () => {
        if (!aktiv) return;
        setDukeNgarkuar(false);
      },
    });
    return () => {
      aktiv = false;
    };
  }, [id, reloadTick]);

  const retry = () => {
    void refreshNetwork();
    setReloadTick(t => t + 1);
  };

  const ingredients =
    produkt && produkt.ingredients.trim()
      ? produkt.ingredients
          .split(/[,;]+/)
          .map(part => part.trim())
          .filter(Boolean)
      : [];

  const unitCents = produkt ? effectivePriceCents(produkt) : 0;
  const isOffer = produkt?.isOffer === true && produkt.offerPriceCents !== null;
  const lineTotalCents = unitCents * quantity;
  const offline = !isConnected || gabimi === MESAZH_PA_INTERNET;

  const handleAddToCart = () => {
    if (!produkt || !produkt.isAvailable || !isConnected) return;
    if (!lejohet()) return;

    const trimmedNote = note.trim().slice(0, MAX_NOTE_LENGTH);
    const existing = items.find(item => item.id === produkt.id);
    const added = Math.min(quantity, MAX_ITEM_QUANTITY - (existing?.quantity ?? 0));

    if (!existing) {
      addItem(produkt, SINGLE_RESTAURANT_ID);
      if (added > 1) {
        updateQuantity(produkt.id, added - 1);
      }
    } else if (added > 0) {
      updateQuantity(produkt.id, added);
    }

    // Fusha bosh nuk e fshin shënimin ekzistues; ai fshihet nga shporta.
    if (trimmedNote) setItemNote(produkt.id, trimmedNote);

    if (added === quantity) {
      shfaqToastShporte('U shtua në shportë', `${added}× ${produkt.name}`);
      kthehu();
      return;
    }

    Alert.alert(
      'Sasia maksimale',
      `Mund të porosisësh deri në ${MAX_ITEM_QUANTITY} copë për produkt. ${
        added > 0 ? `U shtuan vetëm ${added}.` : 'I ke tashmë në shportë.'
      }`,
      [{ text: 'Në rregull', onPress: kthehu }]
    );
  };

  if (!produkt) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ ...stackScreenOptions, title: 'Produkti', headerShown: true }} />
        {dukeNgarkuar ? (
          <View accessibilityLabel="Po ngarkohet produkti">
            <Skeleton style={styles.skeletonHero} />
            <View style={styles.sheetContent}>
              <Skeleton style={styles.skeletonTitle} />
              <Skeleton style={styles.skeletonPrice} />
              <Skeleton style={styles.skeletonText} />
              <Skeleton style={styles.skeletonText} />
            </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.fullState}>
            {offline ? (
              <StateView
                illustration="offline"
                title="Nuk ka internet"
                description="Kontrollo Wi-Fi ose të dhënat mobile, pastaj prek butonin."
                action={{ label: 'Provo përsëri', onPress: retry }}
                secondaryAction={{ label: 'Kthehu', onPress: kthehu }}
              />
            ) : gabimi && gabimi !== PRODUKTI_NUK_U_GJET ? (
              <StateView
                illustration="gabim"
                title="Produkti nuk u ngarkua"
                description={gabimi}
                action={{ label: 'Provo përsëri', onPress: retry }}
                secondaryAction={{ label: 'Kthehu', onPress: kthehu }}
              />
            ) : (
              <StateView
                illustration="nuk-u-gjet"
                title="Produkti nuk u gjet"
                description="Mund të jetë hequr nga menyja."
                action={{ label: 'Provo përsëri', onPress: retry }}
                secondaryAction={{ label: 'Kthehu', onPress: kthehu }}
              />
            )}
          </ScrollView>
        )}
      </View>
    );
  }

  const addTitle = !produkt.isAvailable
    ? 'Nuk është i disponueshëm'
    : !isConnected
      ? 'Pa internet'
      : `Shto · ${formatEuro(lineTotalCents)}`;

  const addDisabled = !produkt.isAvailable || !isConnected || sesioniPoNgarkohet;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: produkt.name, headerShown: false }} />
      <EkraniMeTastiere
        style={styles.flex}
        keyboardVerticalOffset={0}
        contentContainerStyle={styles.content}
        footer={
          <View style={[styles.footer, shadows.medium, { backgroundColor: theme.surface }]}>
            <QuantityStepper
              value={quantity}
              onDecrease={() => setQuantity(v => Math.max(MIN_QTY, v - 1))}
              onIncrease={() => setQuantity(v => Math.min(MAX_ITEM_QUANTITY, v + 1))}
              decreaseDisabled={quantity <= MIN_QTY}
              increaseDisabled={quantity >= MAX_ITEM_QUANTITY}
            />
            <Button
              title={addTitle}
              onPress={handleAddToCart}
              disabled={addDisabled}
              accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
              style={styles.addButton}
            />
          </View>
        }
      >
        <FotoProdukti
          variant="karte"
          madhesiaFoto="full"
          recyclingKey={produkt.id}
          emriProduktit={produkt.name}
          imageUrl={produkt.imageUrl}
          style={styles.hero}
          iconSize={48}
        />

        <View style={[styles.sheet, styles.sheetContent, { backgroundColor: theme.background }]}>
          {offline ? (
            <Banner
              variant="warning"
              title="Nuk ka internet"
              message="Produkti mund të mos jetë i freskët."
              actionLabel="Provo përsëri"
              onAction={retry}
            />
          ) : gabimi ? (
            <Banner variant="error" message={gabimi} actionLabel="Provo përsëri" onAction={retry} />
          ) : null}

          <View style={styles.badges}>
            <Badge label={produkt.category} />
            {isOffer ? <Badge label="Ofertë" tone="primary" /> : null}
          </View>

          <Text accessibilityRole="header" style={[styles.name, { color: theme.text }]}>
            {produkt.name}
          </Text>

          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: isOffer ? theme.primaryStrong : theme.text }]}>
              {formatEuro(unitCents)}
            </Text>
            {isOffer ? (
              <Text style={[styles.oldPrice, { color: theme.textSecondary }]}>
                {formatEuro(produkt.priceCents)}
              </Text>
            ) : null}
          </View>

          {produkt.description ? (
            <Text style={[styles.description, { color: theme.textSecondary }]}>{produkt.description}</Text>
          ) : null}

          {ingredients.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>Përbërësit</Text>
              <View style={styles.chips}>
                {ingredients.map((item, index) => (
                  <View
                    key={`${index}-${item}`}
                    style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  >
                    <Text style={[styles.chipText, { color: theme.text }]}>{item}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View>
            <Input
              label="Shënim për kuzhinën (opsional)"
              icon="create-outline"
              value={note}
              onChangeText={text => setNote(text.slice(0, MAX_NOTE_LENGTH))}
              placeholder="p.sh. pa qepë"
              multiline
              maxLength={MAX_NOTE_LENGTH}
            />
            <Text style={[styles.noteCount, { color: theme.textSecondary }]}>
              {note.length}/{MAX_NOTE_LENGTH}
            </Text>
          </View>
        </View>
      </EkraniMeTastiere>

      <Pressable
        onPress={kthehu}
        style={[styles.back, shadows.medium, { top: insets.top + spacing.xs, backgroundColor: theme.surface }]}
        accessibilityRole="button"
        accessibilityLabel="Kthehu"
      >
        <Ionicons name="chevron-back" size={24} color={theme.text} />
      </Pressable>

      <FletaKerkohetHyrja visible={fletaEHapur} redirect={`/artikull/${produkt.id}`} onClose={mbyllFleten} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  fullState: { flexGrow: 1, justifyContent: 'center', padding: spacing.md },
  content: { padding: 0, paddingBottom: spacing.md },
  hero: { aspectRatio: 1.1, borderRadius: 0 },
  sheet: {
    marginTop: -spacing.lg,
    borderTopLeftRadius: radius.extraLarge,
    borderTopRightRadius: radius.extraLarge,
  },
  sheetContent: { padding: spacing.md, gap: spacing.md },
  back: {
    position: 'absolute',
    left: spacing.md,
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  name: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.extraBold,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  price: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.extraBold,
  },
  oldPrice: {
    fontSize: typography.size.body,
    textDecorationLine: 'line-through',
  },
  description: {
    fontSize: typography.size.body,
    lineHeight: 22,
  },
  section: { gap: spacing.sm },
  sectionTitle: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.extraBold,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderRadius: radius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipText: { fontSize: typography.size.small, fontWeight: typography.weight.semibold },
  noteCount: { textAlign: 'right', fontSize: typography.size.caption, marginTop: spacing.xs },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  addButton: { flex: 1 },
  skeletonHero: { width: '100%', aspectRatio: 1.1, borderRadius: 0 },
  skeletonTitle: { height: 28, width: '70%' },
  skeletonPrice: { height: 28, width: '30%' },
  skeletonText: { height: 16 },
});
