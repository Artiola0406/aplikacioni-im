import type { ProductCategory } from '@/data/restaurant-config';

const CATEGORY_FALLBACK: Record<string, string> = {
  PIZZA:
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80',
  BURGERS:
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=700&q=80',
  DONER:
    'https://images.unsplash.com/photo-1529006557810-274dbbfd42cf?auto=format&fit=crop&w=700&q=80',
  SANDWICH:
    'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=700&q=80',
  PASTA:
    'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=700&q=80',
  SIDES:
    'https://images.unsplash.com/photo-1576107232684-1279f390859f?auto=format&fit=crop&w=700&q=80',
  DRINKS:
    'https://images.unsplash.com/photo-1622483767028-3f66f2b0c3f2?auto=format&fit=crop&w=700&q=80',
};

const DEFAULT_FALLBACK =
  'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=700&q=80';

export function productImageUrl(imageUrl: string | null | undefined, category: string | null): string {
  if (imageUrl && imageUrl.trim().startsWith('http')) {
    return imageUrl.trim();
  }
  if (category && CATEGORY_FALLBACK[category.toUpperCase()]) {
    return CATEGORY_FALLBACK[category.toUpperCase()];
  }
  return DEFAULT_FALLBACK;
}

export function isValidImageUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export { CATEGORY_FALLBACK, DEFAULT_FALLBACK };