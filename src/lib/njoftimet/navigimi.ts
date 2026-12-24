import type { Href } from 'expo-router';

import { routeForRole } from '@/lib/auth-routes';
import { supabase } from '@/lib/supabase';
import type { UserRole } from '@/types';

export type TeDhenatNjoftimit = {
  type?: string;
  orderId?: string;
  status?: string;
};

function nxjerrTeDhenat(data: Record<string, unknown>): TeDhenatNjoftimit {
  return {
    type: typeof data.type === 'string' ? data.type : undefined,
    orderId: typeof data.orderId === 'string' ? data.orderId : undefined,
    status: typeof data.status === 'string' ? data.status : undefined,
  };
}

function llojiPerRolin(type: string, role: UserRole): boolean {
  switch (type) {
    case 'order_new':
      return role === 'restaurant_admin';
    case 'courier_new_order':
      return role === 'driver';
    case 'order_status':
      return (
        role === 'customer' || role === 'restaurant_admin' || role === 'driver'
      );
    case 'order_reminder_pending':
      return role === 'restaurant_admin';
    case 'order_reminder_ready_no_courier':
      return role === 'restaurant_admin' || role === 'driver';
    default:
      return false;
  }
}

async function lexoStatusinPorosise(
  orderId: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from('orders')
    .select('status')
    .eq('id', orderId)
    .maybeSingle();

  if (error || !data?.status) return null;
  return data.status;
}

/** Kthen rruginë e brendshme; nëse nuk përputhet roli/porosia, kthen faqen kryesore të rolit. */
export async function zgjidhRrugenNgaNjoftimi(
  rawData: Record<string, unknown>,
  role: UserRole | null,
  kaSesion: boolean
): Promise<Href> {
  const fallback: Href = role ? routeForRole(role) : '/(tabs)/home';
  if (!kaSesion || !role) return '/(tabs)/home';

  const { type, orderId, status: statusNgaData } = nxjerrTeDhenat(rawData);
  if (!type || !llojiPerRolin(type, role)) return fallback;

  if (
    type === 'courier_new_order' ||
    (type === 'order_reminder_ready_no_courier' && role === 'driver')
  ) {
    return '/(courier)/(panel)' as Href;
  }

  if (
    type === 'order_new' ||
    type === 'order_reminder_pending' ||
    type === 'order_reminder_ready_no_courier'
  ) {
    if (!orderId) return fallback;
    const status = await lexoStatusinPorosise(orderId);
    if (!status) return fallback;
    return `/(admin)/order/${orderId}` as Href;
  }

  if (!orderId) return fallback;

  const statusPorosise =
    statusNgaData ?? (await lexoStatusinPorosise(orderId));
  if (!statusPorosise) return fallback;

  if (role === 'restaurant_admin') {
    return `/(admin)/order/${orderId}` as Href;
  }

  if (role === 'driver') {
    return `/(courier)/order/${orderId}` as Href;
  }

  if (
    type === 'order_status' &&
    statusPorosise === 'on_the_way'
  ) {
    return `/(tabs)/orders/gjurmo/${orderId}` as Href;
  }

  return `/(tabs)/orders/${orderId}` as Href;
}