import { Pressable, StyleSheet, Text, View } from 'react-native';

import FotoProdukti from '@/components/FotoProdukti';
import { effectivePriceCents, formatEuro } from '@/lib';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';

type Props = {
  item: Product;
  onPress: () => void;
};

export default function BaneriOfertes({ item, onPress }: Props) {
  const theme = useTheme();
  const color = theme.onPromoSurface;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Oferta e ditës: ${item.name}, ${formatEuro(effectivePriceCents(item))}`}
      style={({ pressed }) => [
        styles.banner,
        { backgroundColor: theme.promoSurface },
        pressed ? styles.pressed : null,
      ]}
    >
      <View style={styles.text}>
        <Text style={[styles.eyebrow, { color }]}>OFERTA E DITËS</Text>
        <Text style={[styles.name, { color }]} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.prices}>
          <Text style={[styles.price, { color }]}>{formatEuro(effectivePriceCents(item))}</Text>
          <Text style={[styles.oldPrice, { color }]}>{formatEuro(item.priceCents)}</Text>
        </View>
      </View>
      <FotoProdukti
        variant="karte"
        madhesiaFoto="thumb"
        recyclingKey={item.id}
        emriProduktit={item.name}
        imageUrl={item.imageUrl}
        style={styles.photo}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', borderRadius: radius.large, overflow: 'hidden', minHeight: 112 },
  pressed: { transform: [{ scale: 0.98 }] },
  text: { flex: 3, padding: spacing.md, justifyContent: 'center', gap: spacing.xs },
  photo: { flex: 2, width: undefined, aspectRatio: undefined, alignSelf: 'stretch', borderRadius: 0 },
  eyebrow: { fontSize: typography.size.caption, fontWeight: typography.weight.bold },
  name: { fontSize: typography.size.subtitle, fontWeight: typography.weight.extraBold },
  prices: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  price: { fontSize: typography.size.body, fontWeight: typography.weight.extraBold },
  oldPrice: { fontSize: typography.size.small, textDecorationLine: 'line-through' },
});
