/**
 * Burimi i vetëm i konfigurimit të restorantit.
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
  name: 'Restorant',
  tagline: 'Porosi ushqimi',
  cuisine: [],
  rating: 0,
  reviews: 0,
  etaMinutes: '',
  distanceKm: 0,
  image: '',
  productImagePlaceholder: '',
  discount: 0,
  openHours: '',
  deliveryFeeCents: 100,
  description: 'Informacioni i restorantit do të shtohet.',
};

/** E njëjta referencë si RESTAURANT_CONFIG (përdorim në checkout/menu). */
export const RESTAURANT = RESTAURANT_CONFIG;

export function formatMoney(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}

export function eurosToCents(euros: number): number {
  return Math.round(euros * 100);
}

export function centsToEuros(cents: number): number {
  return cents / 100;
}