import { RESTAURANT_CONFIG } from '@/config/restaurant';

export type Product = {
  id: string;
  name: string;
  description: string;
  ingredients: string;
  priceCents: number;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
  isOffer: boolean;
  offerPriceCents: number | null;
};

/** Rresht si kthehet nga Supabase `products`. */
export type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  ingredients?: string | null;
  price_cents?: number | string | null;
  price?: number | string | null;
  category: string | null;
  image_url?: string | null;
  is_available: boolean;
  is_offer?: boolean | null;
  offer_price_cents?: number | string | null;
};

export const productListSelect =
  'id, name, description, ingredients, price_cents, price, category, image_url, is_available, is_offer, offer_price_cents' as const;

export function effectivePriceCents(product: Product): number {
  return product.isOffer && product.offerPriceCents !== null
    ? product.offerPriceCents
    : product.priceCents;
}

export function productRowToMenuItem(row: ProductRow): Product & { image: string } {
  const rawPriceCents =
    row.price_cents !== undefined && row.price_cents !== null
      ? Number(row.price_cents)
      : Math.round(Number(row.price ?? 0) * 100);
  const offerPriceCents =
    row.offer_price_cents !== undefined && row.offer_price_cents !== null
      ? Number(row.offer_price_cents)
      : null;

  const imageUrl = row.image_url?.trim() || RESTAURANT_CONFIG.productImagePlaceholder;
  return {
    id: row.id,
    name: row.name,
    description: row.description?.trim() ?? '',
    ingredients: row.ingredients?.trim() ?? '',
    priceCents: Math.round(rawPriceCents),
    category: row.category?.trim() || 'Të tjera',
    imageUrl,
    image: imageUrl,
    isAvailable: row.is_available,
    isOffer: row.is_offer === true,
    offerPriceCents:
      offerPriceCents !== null && Number.isFinite(offerPriceCents)
        ? Math.round(offerPriceCents)
        : null,
  };
}