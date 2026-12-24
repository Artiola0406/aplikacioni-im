import type { ImageSourcePropType } from 'react-native';

import { RESTAURANT_CONFIG } from '@/config/restaurant';
import {
  gjejFotonLokaleTeProduktit,
  type MadhesiaFotoProdukti,
} from '@/data/fotot-produkteve';

function eshteUrlHttp(url: string): boolean {
  const e = url.trim();
  return e.startsWith('http://') || e.startsWith('https://');
}

export type BurimFotoProdukti =
  | { lloji: 'lokal'; burimi: ImageSourcePropType }
  | { lloji: 'url'; uri: string }
  | null;

/**
 * Rregulla: image_url nga admini (http) → foto lokale nga harta → vend-mbajtës.
 * URL placeholder i konfigurimit trajtohet si mungesë fotoje.
 */
export function zgjidhBuriminFotoProduktit(
  emriProduktit: string,
  imageUrl?: string | null,
  madhesia: MadhesiaFotoProdukti = 'full'
): BurimFotoProdukti {
  const url = imageUrl?.trim() ?? '';
  if (
    url &&
    eshteUrlHttp(url) &&
    url !== RESTAURANT_CONFIG.productImagePlaceholder.trim()
  ) {
    return { lloji: 'url', uri: url };
  }

  const lokal = gjejFotonLokaleTeProduktit(emriProduktit, madhesia);
  if (lokal) {
    return { lloji: 'lokal', burimi: lokal };
  }

  return null;
}