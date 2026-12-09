import { RESTAURANT_CONFIG } from '@/config/restaurant';
import type { MenuItem } from '@/types';

/** Rresht si kthehet nga Supabase `products`. */
export type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  ingredients?: string | null;
  price: number | string;
  category: string | null;
  is_available: boolean;
  image_url?: string | null;
};

const PRODUCT_SELECT =
  'id, name, description, price, category, is_available, image_url' as const;

export const productListSelect = PRODUCT_SELECT;

export function productRowToMenuItem(row: ProductRow): MenuItem {
  const price = Number(row.price);
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    ingredients: row.ingredients?.trim() ?? '',
    priceCents: Math.round(price * 100),
    category: row.category ?? 'Të tjera',
    image: row.image_url?.trim() || RESTAURANT_CONFIG.productImagePlaceholder,
    isAvailable: row.is_available,
  };
}