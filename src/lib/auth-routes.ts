import type { Href } from 'expo-router';

import type { UserRole } from '@/types';

/** Rruga kryesore pas hyrjes sipas rolit në `profiles` (roli nuk vjen nga formulari). */
export function routeForRole(role: UserRole): Href {
  if (role === 'restaurant_admin') return '/(admin)/(panel)';
  if (role === 'driver') return '/(courier)/(panel)' as Href;
  if (role === 'customer') return '/(tabs)/home';
  const _exhaustive: never = role;
  return _exhaustive;
}