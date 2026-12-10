/**
 * Burimi i vetëm i konfigurimit të restorantit (emër placeholder deri të zgjedhet partneri zyrtar).
 * Produktet vijnë nga Supabase. Tarifa e dërgesës: 100 cent = 1.00 €, në përputhje me
 * `v_delivery_fee := 100` te `supabase/migrations/phase4/05_create_order_function.sql`.
 */

export const RESTAURANT_ID = 'local-restaurant';

/** Alias i vjetër — i njëjti identifikues shporte. */
export const SINGLE_RESTAURANT_ID = RESTAURANT_ID;

export type RestaurantConfig = {
  id: string;
  name: string;
  tagline: string;
  cuisine: string[];
  rating: number;
  reviews: number;
  etaMinutes: string;
  distanceKm: number;
  image: string;
  productImagePlaceholder: string;
  discount: number;
  openHours: string;
  deliveryFeeCents: number;
  description: string;
};

export const RESTAURANT_CONFIG: RestaurantConfig = {
  id: RESTAURANT_ID,
  name: 'Restorant lokal',
  tagline: 'Porosi ushqimi · demo universitar',
  cuisine: ['Fast food', 'Pizza', 'Burgerë', 'Pasta'],
  rating: 4.7,
  reviews: 0,
  etaMinutes: '25–35 min',
  distanceKm: 1.0,
  image:
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
  productImagePlaceholder:
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=700&q=80',
  discount: 0,
  openHours: '10:00–23:00',
  deliveryFeeCents: 100,
  description:
    'Menu demonstruese për porosi në shtëpi. Emri dhe identiteti vizual do të përditësohen kur të zgjedhet restoranti partner.',
};

/** E njëjta referencë si RESTAURANT_CONFIG (përdorim në checkout/menu). */
export const RESTAURANT = RESTAURANT_CONFIG;

export const PRODUCT_CATEGORIES = [
  'PIZZA',
  'BURGERS',
  'DONER',
  'SANDWICH',
  'PASTA',
  'SIDES',
  'DRINKS',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export function formatMoney(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export function eurosToCents(euros: number): number {
  return Math.round(euros * 100);
}

export function centsToEuros(cents: number): number {
  return cents / 100;
}