import { useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import ProductImage, { type ProductImageVariant } from '@/components/ui/ProductImage';
import { zgjidhBuriminFotoProduktit } from '@/lib/burimi-foto-produktit';

type Props = {
  emriProduktit: string;
  imageUrl?: string | null;
  variant?: ProductImageVariant;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  accessibilityLabel?: string;
};

export default function FotoProdukti({
  emriProduktit,
  imageUrl,
  variant = 'karte',
  style,
  iconSize,
  accessibilityLabel,
}: Props) {
  const source = useMemo(() => {
    const burim = zgjidhBuriminFotoProduktit(emriProduktit, imageUrl);
    if (!burim) return null;
    if (burim.lloji === 'lokal') return burim.burimi;
    return { uri: burim.uri };
  }, [emriProduktit, imageUrl]);

  return (
    <ProductImage
      source={source}
      emriProduktit={emriProduktit}
      variant={variant}
      style={style}
      iconSize={iconSize}
      accessibilityLabel={accessibilityLabel}
    />
  );
}