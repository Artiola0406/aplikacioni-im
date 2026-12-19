import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import FotoProdukti from '@/components/FotoProdukti';
import { effectivePriceCents, formatEuro } from '@/lib';
import { radius, shadows, spacing, useTheme } from '@/theme';
import type { Product } from '@/types';

type Item = Product & { image?: string };

type Props = {
  item: Item;
  onPress: () => void;
  onAdd: (item: Item) => void;
  /** Kur true, shtimi në shportë është i çaktivizuar (p.sh. pa internet). */
  addDisabled?: boolean;
};

export function ProductCardSkeleton() {
  const theme = useTheme();
  return (
    <View style={[styles.card, shadows.small, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[styles.skeletonImage, { backgroundColor: theme.surfaceMuted }]} />
      <View style={[styles.skeletonLine, styles.skeletonLineWide, { backgroundColor: theme.surfaceMuted }]} />
      <View style={[styles.skeletonLine, { backgroundColor: theme.primarySurface }]} />
      <View style={[styles.skeletonLine, styles.skeletonLineShort, { backgroundColor: theme.surfaceMuted }]} />
    </View>
  );
}

function ProductCard({ item, onPress, onAdd, addDisabled = false }: Props) {
  const theme = useTheme();
  const unavailable = !item.isAvailable;
  const isOffer = item.isOffer && item.offerPriceCents !== null;
  const effective = effectivePriceCents(item);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        shadows.small,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: unavailable ? 0.55 : 1,
        },
        pressed && !unavailable ? styles.pressed : null,
      ]}
    >
      <View>
        <FotoProdukti
          variant="karte"
          madhesiaFoto="thumb"
          recyclingKey={item.id}
          emriProduktit={item.name}
          imageUrl={item.imageUrl || item.image}
        />
        {isOffer ? (
          <View style={[styles.offerBadge, { backgroundColor: theme.primary }]}>
            <Text style={[styles.offerBadgeText, { color: theme.onPrimary }]}>Ofertë</Text>
          </View>
        ) : null}
        {unavailable ? (
          <View style={[styles.unavailableBadge, { backgroundColor: theme.textSecondary }]}>
            <Text style={[styles.unavailableText, { color: theme.onPrimary }]}>Nuk ka</Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
        {item.name}
      </Text>
      <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
        {item.description}
      </Text>

      <View style={styles.footer}>
        <View style={styles.priceCol}>
          {isOffer ? (
            <Text style={[styles.oldPrice, { color: theme.textSecondary }]}>
              {formatEuro(item.priceCents)}
            </Text>
          ) : null}
          <Text style={[styles.price, { color: isOffer ? theme.primary : theme.text }]}>
            {formatEuro(effective)}
          </Text>
        </View>
        {!unavailable ? (
          <Pressable
            onPress={() => onAdd(item)}
            disabled={addDisabled}
            style={[
              styles.addBtn,
              { backgroundColor: theme.primary, opacity: addDisabled ? 0.45 : 1 },
            ]}
            accessibilityLabel="Shto në shportë"
            accessibilityState={{ disabled: addDisabled }}
          >
            <Ionicons name="add" size={22} color={theme.onPrimary} />
          </Pressable>
        ) : (
          <View style={styles.addPlaceholder} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: radius.large,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  name: {
    marginTop: spacing.sm,
    fontSize: 14,
    fontWeight: '700',
    minHeight: 36,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    minHeight: 32,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  priceCol: { flex: 1, paddingRight: spacing.xs },
  oldPrice: {
    fontSize: 11,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlaceholder: { width: 44, height: 44 },
  offerBadge: {
    position: 'absolute',
    top: spacing.xs,
    left: spacing.xs,
    borderRadius: radius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  offerBadgeText: { fontSize: 10, fontWeight: '800' },
  unavailableBadge: {
    position: 'absolute',
    top: spacing.xs,
    right: spacing.xs,
    borderRadius: radius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  unavailableText: { fontSize: 10, fontWeight: '700' },
  skeletonImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.medium,
  },
  skeletonLine: {
    height: 10,
    borderRadius: radius.small,
    marginTop: spacing.sm,
  },
  skeletonLineWide: { width: '85%' },
  skeletonLineShort: { width: '45%', marginBottom: spacing.sm },
});

export default memo(ProductCard);