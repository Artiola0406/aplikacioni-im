import { Pressable, StyleSheet, Text, View } from 'react-native';

import ProductImage from '@/components/ui/ProductImage';
import type { Restaurant } from '@/types';
import { formatMoney } from '@/lib/money';
import { radius, shadows, spacing, typography, useTheme } from '@/theme';

type Props = {
  restaurant: Restaurant;
  onPress: (restaurant: Restaurant) => void;
};

export default function RestaurantCard({ restaurant, onPress }: Props) {
  const theme = useTheme();

  return (
    <Pressable onPress={() => onPress(restaurant)} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <ProductImage imageUrl={restaurant.image} style={styles.image} />
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={[styles.name, { color: theme.text }]}>{restaurant.name}</Text>
          <View style={[styles.badge, { backgroundColor: theme.primarySurface }]}><Text style={[styles.badgeText, { color: theme.primary }]}>{restaurant.badge}</Text></View>
        </View>
        <Text style={[styles.meta, { color: theme.textSecondary }]}>{restaurant.cuisine.join(' · ')}</Text>
        <View style={styles.infoRow}>
          <Text style={[styles.offer, { color: theme.warning }]}>-{restaurant.discount}% ZBRITJE</Text>
          <Text style={[styles.rating, { color: theme.text }]}>★ {restaurant.rating} ({restaurant.reviews})</Text>
        </View>
        <View style={styles.bottomRow}>
          <Text style={[styles.metaText, { color: theme.textSecondary }]}>{restaurant.etaMinutes}</Text>
          <Text style={[styles.metaText, { color: theme.textSecondary }]}>{restaurant.distanceKm.toFixed(1)} km</Text>
        </View>
        <Text style={[styles.delivery, { color: theme.textSecondary }]}>Dërgesë {formatMoney(restaurant.deliveryFeeCents)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.extraLarge,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadows.medium,
    flexDirection: 'row',
    padding: spacing.sm,
    gap: spacing.sm,
  },
  image: { width: 92, height: 92, borderRadius: radius.large },
  content: { flex: 1, justifyContent: 'space-between' },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  name: { fontSize: 18, fontWeight: '700' },
  badge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.small },
  badgeText: { fontSize: typography.size.caption, fontWeight: '700' },
  meta: { fontSize: typography.size.caption, marginTop: spacing.xs },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  offer: { fontSize: 15, fontWeight: '800' },
  rating: { fontWeight: '600' },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  metaText: { fontSize: typography.size.caption },
  delivery: { fontSize: typography.size.caption, marginTop: spacing.sm },
});
