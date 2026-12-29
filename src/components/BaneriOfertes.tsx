import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import FotoProdukti from '@/components/FotoProdukti';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { effectivePriceCents, formatEuro } from '@/lib';
import { radius, spacing, typography, useTheme } from '@/theme';
import type { Product } from '@/types';

const ROTATE_MS = 3_000;

type Props = {
  items: Product[];
  onPress: (item: Product) => void;
};

type OfferProps = {
  item: Product;
  width: number;
  onPress: () => void;
};

/** Të gjitha ofertat e ditës, që ndërrohen vetë dhe rrëshqiten me gisht. */
export default function BaneriOfertes({ items, onPress }: Props) {
  const theme = useTheme();
  const reduceMotion = useReduceMotion();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const count = items.length;
  const current = index < count ? index : 0;

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, [])
  );

  useEffect(() => {
    if (!focused || dragging || reduceMotion || count < 2 || width === 0) return;

    const timer = setTimeout(() => {
      const next = (current + 1) % count;
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
      setIndex(next);
    }, ROTATE_MS);

    return () => clearTimeout(timer);
  }, [count, current, dragging, focused, reduceMotion, width]);

  return (
    <View
      style={styles.container}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setDragging(true)}
        onScrollEndDrag={() => setDragging(false)}
        onMomentumScrollEnd={event => {
          if (width > 0) setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
        }}
      >
        {items.map(item => (
          <Oferta key={item.id} item={item} width={width} onPress={() => onPress(item)} />
        ))}
      </ScrollView>
      {count > 1 ? (
        <View style={styles.dots}>
          {items.map((item, position) => (
            <View
              key={item.id}
              style={[
                styles.dot,
                { backgroundColor: position === current ? theme.primaryStrong : theme.border },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Oferta({ item, width, onPress }: OfferProps) {
  const theme = useTheme();
  const color = theme.onPromoSurface;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Oferta e ditës: ${item.name}, ${formatEuro(effectivePriceCents(item))}`}
      style={({ pressed }) => [
        styles.banner,
        width > 0 ? { width } : null,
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
  container: { gap: spacing.xs },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xs },
  dot: { width: 8, height: 8, borderRadius: radius.round },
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
