import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import FotoProdukti from '@/components/FotoProdukti';
import { QuantityStepper, Skeleton } from '@/components/ui';
import { MAX_ITEM_QUANTITY } from '@/context/cart-context';
import { effectivePriceCents, formatEuro } from '@/lib';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';

type Item = Product & { image?: string };

type Props = {
  item: Item;
  /** Sa copë janë në shportë; mbi 0 butoni `+` bëhet stepper. */
  quantity: number;
  onPress: () => void;
  onAdd: (item: Item) => void;
  onRemove: (item: Item) => void;
  /** Kur true, shtimi në shportë është i çaktivizuar (p.sh. pa internet). */
  addDisabled?: boolean;
};

export function ProductCardSkeleton() {
  const theme = useTheme();
  return (
    <View style={[styles.card, shadows.small, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Skeleton style={styles.skeletonImage} />
      <Skeleton style={[styles.skeletonLine, styles.skeletonLineWide]} />
      <Skeleton style={[styles.skeletonLine, styles.skeletonLineShort]} />
      <Skeleton style={styles.skeletonButton} />
    </View>
  );
}

function ProductCard({ item, quantity, onPress, onAdd, onRemove, addDisabled = false }: Props) {
  const theme = useTheme();
  const unavailable = !item.isAvailable;
  const isOffer = item.isOffer && item.offerPriceCents !== null;
  const effective = effectivePriceCents(item);
  const discount =
    isOffer && effective < item.priceCents
      ? Math.round(((item.priceCents - effective) / item.priceCents) * 100)
      : 0;

  return (
    <Pressable
      accessibilityRole="button"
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
          style={styles.image}
        />
        {discount > 0 ? (
          <View style={[styles.badge, styles.badgeLeft, { backgroundColor: theme.accent }]}>
            <Text style={[styles.badgeText, { color: theme.onPrimary }]}>-{discount}%</Text>
          </View>
        ) : null}
        {unavailable ? (
          <View style={[styles.badge, styles.badgeRight, { backgroundColor: theme.surface }]}>
            <Text style={[styles.badgeText, { color: theme.text }]}>Nuk ka</Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.name, { color: theme.text }]} numberOfLines={2}>
        {item.name}
      </Text>

      <View style={styles.footer}>
        <View>
          {isOffer ? (
            <Text style={[styles.oldPrice, { color: theme.textSecondary }]}>
              {formatEuro(item.priceCents)}
            </Text>
          ) : null}
          <Text style={[styles.price, { color: isOffer ? theme.primaryStrong : theme.text }]}>
            {formatEuro(effective)}
          </Text>
        </View>
        {unavailable ? null : quantity > 0 ? (
          <QuantityStepper
            size="sm"
            value={quantity}
            onDecrease={() => onRemove(item)}
            onIncrease={() => onAdd(item)}
            increaseDisabled={addDisabled || quantity >= MAX_ITEM_QUANTITY}
          />
        ) : (
          <Pressable
            onPress={() => onAdd(item)}
            disabled={addDisabled}
            style={[
              styles.addBtn,
              { backgroundColor: theme.primaryStrong, opacity: addDisabled ? 0.45 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Shto ${item.name} në shportë`}
            accessibilityState={{ disabled: addDisabled }}
          >
            <Ionicons name="add" size={24} color={theme.onPrimaryStrong} />
          </Pressable>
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
  image: { aspectRatio: 1 },
  name: {
    marginTop: spacing.sm,
    fontSize: typography.size.small,
    fontWeight: typography.weight.bold,
    minHeight: 38,
  },
  footer: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  oldPrice: {
    fontSize: typography.size.caption,
    textDecorationLine: 'line-through',
  },
  price: {
    fontSize: typography.size.body,
    fontWeight: typography.weight.extraBold,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    borderRadius: radius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  badgeLeft: { left: spacing.sm },
  badgeRight: { right: spacing.sm },
  badgeText: { fontSize: typography.size.caption, fontWeight: typography.weight.bold },
  skeletonImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.medium,
  },
  skeletonLine: { height: 12, marginTop: spacing.sm },
  skeletonLineWide: { width: '85%' },
  skeletonLineShort: { width: '45%' },
  skeletonButton: { height: 44, marginTop: spacing.sm, borderRadius: radius.medium },
});

export default memo(ProductCard);
