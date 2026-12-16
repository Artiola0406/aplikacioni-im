import { Stack, router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import {
  Badge,
  Button,
  ErrorState,
  Input,
  LoadingState,
  OfflineBanner,
  OFFLINE_ACTION_HINT,
} from '@/components/ui';
import FotoProdukti from '@/components/FotoProdukti';
import { SINGLE_RESTAURANT_ID } from '@/config/restaurant';
import { useCart } from '@/context/cart-context';
import { useNetworkState } from '@/hooks/use-network-state';
import { effectivePriceCents, formatEuro } from '@/lib';
import { supabase } from '@/lib/supabase';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';
import { productListSelect, productRowToMenuItem, type ProductRow } from '@/types/product';

const MIN_QTY = 1;
const MAX_QTY = 20;
const MAX_NOTE_LENGTH = 200;
/** Hapësirë në fund të listës që fusha e shënimit të mos mbulohet nga footer-i fiks. */
const SCROLL_FOOTER_INSET = 112;

export default function DetajetProduktit() {
  const theme = useTheme();
  const { isConnected } = useNetworkState();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { addItem, items, updateQuantity, setItemNote } = useCart();
  const [produkt, setProdukt] = useState<Product | null>(null);
  const [dukeNgarkuar, setDukeNgarkuar] = useState(true);
  const [gabimi, setGabimi] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(MIN_QTY);
  const [note, setNote] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const scrollNoteIntoView = () => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  };

  useEffect(() => {
    let aktiv = true;

    async function ngarko() {
      if (!id) {
        setGabimi('Produkti nuk u gjet.');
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
        setGabimi(shpjegoGabiminSupabase(error.message));
        setProdukt(null);
      } else if (!data) {
        setGabimi('Produkti nuk u gjet.');
        setProdukt(null);
      } else {
        setProdukt(productRowToMenuItem(data as ProductRow));
      }
      setDukeNgarkuar(false);
    }

    void ngarko();
    return () => {
      aktiv = false;
    };
  }, [id, reloadTick]);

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

  const handleAddToCart = () => {
    if (!produkt || !produkt.isAvailable || !isConnected) return;

    const trimmedNote = note.trim().slice(0, MAX_NOTE_LENGTH);
    const existing = items.find(item => item.id === produkt.id);

    if (!existing) {
      addItem(produkt, SINGLE_RESTAURANT_ID);
      if (quantity > 1) {
        updateQuantity(produkt.id, quantity - 1);
      }
    } else {
      updateQuantity(produkt.id, quantity);
    }

    setItemNote(produkt.id, trimmedNote);

    Alert.alert(
      'U shtua në shportë',
      `${quantity}× ${produkt.name}`,
      [{ text: 'Në rregull', onPress: () => router.replace('/(tabs)/home') }]
    );
  };

  const decQty = () => setQuantity(v => Math.max(MIN_QTY, v - 1));
  const incQty = () => setQuantity(v => Math.min(MAX_QTY, v + 1));

  if (dukeNgarkuar) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Produkti', headerShown: true }} />
        <LoadingState label="Po ngarkohet produkti..." />
      </SafeAreaView>
    );
  }

  if (gabimi || !produkt) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Produkti', headerShown: true }} />
        <View style={styles.centered}>
          <ErrorState
            message={gabimi ?? 'Produkti nuk u gjet.'}
            onRetry={() => setReloadTick(t => t + 1)}
          />
        </View>
      </SafeAreaView>
    );
  }

  const addTitle = !produkt.isAvailable
    ? 'Nuk është i disponueshëm'
    : !isConnected
      ? 'Pa internet'
      : `Shto në shportë · ${formatEuro(lineTotalCents)}`;

  const addDisabled = !produkt.isAvailable || !isConnected;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['bottom']}>
      <Stack.Screen options={{ title: produkt.name, headerShown: true }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <OfflineBanner />
        <FotoProdukti
          variant="karte"
          emriProduktit={produkt.name}
          imageUrl={produkt.imageUrl}
          style={styles.heroImage}
          iconSize={48}
        />

        <Text style={[styles.name, { color: theme.text }]}>{produkt.name}</Text>
        <Badge label={produkt.category} tone="primary" style={styles.categoryBadge} />

        {produkt.description ? (
          <Text style={[styles.description, { color: theme.textSecondary }]}>{produkt.description}</Text>
        ) : null}

        {ingredients.length > 0 ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Përbërësit</Text>
            {ingredients.map(item => (
              <View key={item} style={styles.ingredientRow}>
                <Text style={[styles.bullet, { color: theme.primary }]}>•</Text>
                <Text style={[styles.ingredientText, { color: theme.textSecondary }]}>{item}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.priceRow}>
          {isOffer ? (
            <Text style={[styles.oldPrice, { color: theme.textSecondary }]}>
              {formatEuro(produkt.priceCents)}
            </Text>
          ) : null}
          <Text style={[styles.price, { color: isOffer ? theme.primary : theme.text }]}>
            {formatEuro(unitCents)}
          </Text>
          {isOffer ? <Badge label="Ofertë" tone="primary" /> : null}
        </View>

        <Text style={[styles.qtyLabel, { color: theme.text }]}>Sasia</Text>
        <View style={[styles.qtyRow, { backgroundColor: theme.surfaceMuted }]}>
          <Pressable
            onPress={decQty}
            disabled={quantity <= MIN_QTY}
            style={[styles.qtyBtn, { backgroundColor: theme.text, opacity: quantity <= MIN_QTY ? 0.35 : 1 }]}
            accessibilityLabel="Zvogëlo sasinë"
          >
            <Text style={[styles.qtyBtnText, { color: theme.onPrimary }]}>−</Text>
          </Pressable>
          <Text style={[styles.qtyValue, { color: theme.text }]}>{quantity}</Text>
          <Pressable
            onPress={incQty}
            disabled={quantity >= MAX_QTY}
            style={[styles.qtyBtn, { backgroundColor: theme.text, opacity: quantity >= MAX_QTY ? 0.35 : 1 }]}
            accessibilityLabel="Rrit sasinë"
          >
            <Text style={[styles.qtyBtnText, { color: theme.onPrimary }]}>+</Text>
          </Pressable>
        </View>

        <Input
          label="Shënim (p.sh. pa qepë)"
          value={note}
          onChangeText={text => setNote(text.slice(0, MAX_NOTE_LENGTH))}
          placeholder="Opsionale"
          multiline
          maxLength={MAX_NOTE_LENGTH}
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          onSubmitEditing={() => Keyboard.dismiss()}
          onFocus={scrollNoteIntoView}
          inputStyle={[
            styles.noteInput,
            { color: theme.text },
          ]}
          containerStyle={styles.noteField}
        />
        <View style={styles.noteMetaRow}>
          <Text style={[styles.noteCount, { color: theme.textSecondary }]}>
            {note.length}/{MAX_NOTE_LENGTH}
          </Text>
          <Pressable
            onPress={() => Keyboard.dismiss()}
            accessibilityRole="button"
            accessibilityLabel="Mbyll tastierën"
            hitSlop={8}
            style={styles.noteDoneBtn}
          >
            <Text style={[styles.noteDoneText, { color: theme.primary }]}>Gati</Text>
          </Pressable>
        </View>
        </ScrollView>

        <View style={[styles.footer, { backgroundColor: theme.surface, borderTopColor: theme.border }]}>
          <Button
            title={addTitle}
            onPress={handleAddToCart}
            disabled={addDisabled}
            accessibilityHint={!isConnected ? OFFLINE_ACTION_HINT : undefined}
            style={styles.addButton}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', padding: spacing.md },
  scroll: { flex: 1 },
  content: { padding: spacing.md, paddingBottom: SCROLL_FOOTER_INSET + spacing.lg },
  heroImage: {
    marginBottom: spacing.md,
  },
  name: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.sm,
  },
  categoryBadge: { marginBottom: spacing.md },
  description: {
    fontSize: typography.size.body,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  section: { marginBottom: spacing.md },
  sectionTitle: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.sm,
  },
  ingredientRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, marginBottom: spacing.xs },
  bullet: { fontSize: typography.size.body, lineHeight: 22 },
  ingredientText: { flex: 1, fontSize: typography.size.body, lineHeight: 22 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  oldPrice: {
    fontSize: typography.size.body,
    textDecorationLine: 'line-through',
    fontWeight: typography.weight.medium,
  },
  price: {
    fontSize: typography.size.title,
    fontWeight: typography.weight.bold,
  },
  qtyLabel: {
    fontSize: typography.size.subtitle,
    fontWeight: typography.weight.bold,
    marginBottom: spacing.sm,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.medium,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  qtyBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontSize: 22, fontWeight: typography.weight.bold },
  qtyValue: { fontSize: typography.size.subtitle, fontWeight: typography.weight.bold },
  noteField: { marginTop: spacing.sm },
  noteInput: {
    minHeight: 96,
    textAlignVertical: 'top',
    alignSelf: 'stretch',
  },
  noteMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  noteCount: { fontSize: typography.size.caption },
  noteDoneBtn: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  noteDoneText: { fontSize: typography.size.body, fontWeight: typography.weight.semibold },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    paddingBottom: spacing.lg,
  },
  addButton: { width: '100%' },
});