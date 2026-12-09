/** Konfigurim statik për restorantin e vetëm (Faza 3). Produktet vijnë nga Supabase. */

export const SINGLE_RESTAURANT_ID = 'local-restaurant';

export type RestaurantConfig = {
  id: string;
  name: string;
  cuisine: string[];
  rating: number;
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
  id: SINGLE_RESTAURANT_ID,
  name: 'Pizza Mojo',
  cuisine: ['Pizza', 'Italiana'],
  rating: 4.8,
  etaMinutes: '15-20 min',
  distanceKm: 1.2,
  image:
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
  productImagePlaceholder:
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=700&q=80',
  discount: 10,
  openHours: '11:00–22:30',
  deliveryFeeCents: 300,
  description:
    'Kuzhina tonë sjell një përvojë të shpejtë dhe të shijshme, me përbërës të freskët dhe porosi të shpejta.',
};