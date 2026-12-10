import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { supabase } from '@/lib/supabase';

export type AvailableDeliveryOrder = {
  id: string;
  total_cents: number;
  created_at: string;
};

/** Porosi të marra nga korrieri (RLS `orders_select_courier_claimed`; pa RPC të ri). */
export type ClaimedActiveOrder = {
  id: string;
  total_cents: number;
  created_at: string;
  status: string;
  delivery_address: string;
};

export type CourierRpcResult<T> = { ok: true; data: T } | { ok: false; error: string };

const ACTIVE_CLAIMED_STATUSES = ['ready_for_delivery', 'on_the_way'] as const;

export async function listMyActiveClaimedOrders(
  courierId: string
): Promise<CourierRpcResult<ClaimedActiveOrder[]>> {
  const { data, error } = await supabase
    .from('orders')
    .select('id, total_cents, created_at, status, delivery_address')
    .eq('courier_id', courierId)
    .in('status', [...ACTIVE_CLAIMED_STATUSES])
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, error: shpjegoGabiminSupabase(error.message) };
  }
  return { ok: true, data: (data ?? []) as ClaimedActiveOrder[] };
}

export async function listAvailableDeliveryOrders(): Promise<
  CourierRpcResult<AvailableDeliveryOrder[]>
> {
  const { data, error } = await supabase.rpc('list_available_delivery_orders');
  if (error) {
    return { ok: false, error: shpjegoGabiminSupabase(error.message) };
  }
  return { ok: true, data: (data ?? []) as AvailableDeliveryOrder[] };
}

export async function claimOrder(orderId: string): Promise<CourierRpcResult<string>> {
  const { data, error } = await supabase.rpc('claim_order', { p_order_id: orderId });
  if (error) {
    return { ok: false, error: shpjegoGabiminSupabase(error.message) };
  }
  if (!data) {
    return { ok: false, error: 'Porosia nuk u mor.' };
  }
  return { ok: true, data: String(data) };
}

export async function setDeliveryStatus(
  orderId: string,
  newStatus: 'on_the_way' | 'delivered'
): Promise<CourierRpcResult<string>> {
  const { data, error } = await supabase.rpc('set_delivery_status', {
    p_order_id: orderId,
    p_new_status: newStatus,
  });
  if (error) {
    return { ok: false, error: shpjegoGabiminSupabase(error.message) };
  }
  if (!data) {
    return { ok: false, error: 'Statusi nuk u përditësua.' };
  }
  return { ok: true, data: String(data) };
}

export async function upsertCourierLocation(input: {
  orderId: string;
  courierId: string;
  latitude: number;
  longitude: number;
}): Promise<CourierRpcResult<void>> {
  const { error } = await supabase.from('courier_locations').upsert(
    {
      order_id: input.orderId,
      courier_id: input.courierId,
      latitude: input.latitude,
      longitude: input.longitude,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'order_id' }
  );
  if (error) {
    return { ok: false, error: shpjegoGabiminSupabase(error.message) };
  }
  return { ok: true, data: undefined };
}