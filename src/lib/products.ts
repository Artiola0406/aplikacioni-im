import { productImageUrl } from '@/constants/product-images';
import { eurosToCents } from '@/data/restaurant-config';
import type { MenuItem, ProductRow } from '@/types';

export function mapProductRowToMenuItem(row: ProductRow): MenuItem {
  const priceNumber = Number(row.price);
  return {
    id: row.id,
    name: row.name,
    description: row.description?.trim() ?? '',
    ingredients: row.ingredients?.trim() ?? '',
    priceCents: eurosToCents(priceNumber),
    category: row.category?.trim() ?? '',
    image: productImageUrl(row.image_url, row.category),
    isAvailable: row.is_available,
  };
}