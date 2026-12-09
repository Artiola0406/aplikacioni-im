/** Konfigurimi i restorantit të vetëm në MVP — URBAN BITE */
export const RESTAURANT_ID = 'urban-bite';

export const RESTAURANT = {
  id: RESTAURANT_ID,
  name: 'URBAN BITE',
  tagline: 'Fast food · Pizza · Burger · Doner',
  cuisine: ['Pizza', 'Burger', 'Doner', 'Sandwich', 'Pasta'],
  rating: 4.7,
  reviews: 842,
  etaMinutes: '20–35 min',
  distanceKm: 1.4,
  image:
    'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
  openHours: '10:00–23:00',
  /** 1.00 € */
  deliveryFeeCents: 100,
} as const;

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