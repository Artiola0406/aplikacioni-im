import { RESTAURANT, RESTAURANT_ID, formatMoney } from '@/data/restaurant-config';
import type { Restaurant } from '@/types';

export { formatMoney };

/** Lista e shfaqur në Home — një restorant (URBAN BITE), menyja nga Supabase. */
export const restaurants: Restaurant[] = [
  {
    id: RESTAURANT_ID,
    name: RESTAURANT.name,
    cuisine: [...RESTAURANT.cuisine],
    rating: RESTAURANT.rating,
    reviews: RESTAURANT.reviews,
    etaMinutes: RESTAURANT.etaMinutes,
    distanceKm: RESTAURANT.distanceKm,
    image: RESTAURANT.image,
    discount: 0,
    badge: 'Urban',
    openHours: RESTAURANT.openHours,
    deliveryFeeCents: RESTAURANT.deliveryFeeCents,
    menu: [],
  },
];