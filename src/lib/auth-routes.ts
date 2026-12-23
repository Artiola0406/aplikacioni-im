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

function normalizeRedirectParam(redirectParam?: string | string[]): string | undefined {
  if (redirectParam === undefined) return undefined;
  const raw = Array.isArray(redirectParam) ? redirectParam[0] : redirectParam;
  return raw?.trim() || undefined;
}

/** Vetëm rrugë relative të brendshme; jo URL të jashtme ose skema të pasigurta. */
export function isSafeInternalPath(path: string): boolean {
  const trimmed = path.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return false;
  return true;
}

/** Destinacion pas login-it: checkout vetëm për klientin; admin/korrier shkojnë në panelin e rolit. */
export function resolvePostAuthHref(role: UserRole, redirectParam?: string | string[]): Href {
  const roleHome = routeForRole(role);
  const raw = normalizeRedirectParam(redirectParam);
  if (!raw || !isSafeInternalPath(raw)) return roleHome;

  if (role !== 'customer') return roleHome;

  const pathOnly = raw.split('?')[0]?.split('#')[0] ?? raw;

  const orderLegacyMatch = /^\/order\/([^/?#]+)/.exec(pathOnly);
  if (orderLegacyMatch?.[1]) {
    return `/(tabs)/orders/${orderLegacyMatch[1]}` as Href;
  }

  const customerAllowed =
    pathOnly === '/checkout' ||
    pathOnly.startsWith('/(tabs)/orders/') ||
    pathOnly.startsWith('/artikull/') ||
    pathOnly.startsWith('/(tabs)/');

  if (customerAllowed) return raw as Href;
  return roleHome;
}