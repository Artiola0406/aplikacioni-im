import { memo, useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import ProductImage, { type ProductImageVariant } from '@/components/ui/ProductImage';
import type { MadhesiaFotoProdukti } from '@/data/fotot-produkteve';
import { zgjidhBuriminFotoProduktit } from '@/lib/burimi-foto-produktit';

type Props = {
  emriProduktit: string;
  imageUrl?: string | null;
  variant?: ProductImageVariant;
  /** thumb për lista; full për detaj / preview admin. */
  madhesiaFoto?: MadhesiaFotoProdukti;
  recyclingKey?: string;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  accessibilityLabel?: string;
};

function FotoProduktiInner({
  emriProduktit,
  imageUrl,
  variant = 'karte',
  madhesiaFoto = 'full',
  recyclingKey,
  style,
  iconSize,
  accessibilityLabel,
}: Props) {
  const source = useMemo(() => {
    const burim = zgjidhBuriminFotoProduktit(emriProduktit, imageUrl, madhesiaFoto);
    if (!burim) return null;
    if (burim.lloji === 'lokal') return burim.burimi;
    return { uri: burim.uri };
  }, [emriProduktit, imageUrl, madhesiaFoto]);

  return (
    <ProductImage
      source={source}
      emriProduktit={emriProduktit}
      variant={variant}
      recyclingKey={recyclingKey}
      style={style}
      iconSize={iconSize}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

export default memo(FotoProduktiInner);