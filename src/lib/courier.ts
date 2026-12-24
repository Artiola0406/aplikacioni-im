import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { supabase } from '@/lib/supabase';
import type { OrderItemRow, OrderRow, OrderStatus } from '@/types';

export const POLL_MS = 20_000;

export type AvailableDeliveryOrder = {
  id: string;
  total_cents: number;
  created_at: string;
};

export type MyCourierDeliveryOrder = {
  id: string;
  total_cents: number;
  created_at: string;
  status: OrderStatus;
  delivery_address: string | null;
  delivery_lat?: number | null;
  delivery_lng?: number | null;
};

export type CourierRpcResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type CourierOrderDetailResult =
  | { ok: true; order: OrderRow; items: OrderItemRow[] }
  /** `notFound`: porosia nuk ekziston ose nuk i takon më korrierit. */
  | { ok: false; error: string; notFound?: boolean };

const CLAIM_TAKEN_MESSAGE = 'Kjo porosi u mor nga një korrier tjetër.';

function mapClaimError(message: string): string {
  const normalized = message.toLowerCase();
  if (
    normalized.includes('nuk është e disponueshme për marrje') ||
    normalized.includes('nuk eshte e disponueshme per marrje')
  ) {
    return CLAIM_TAKEN_MESSAGE;
  }
  return shpjegoGabiminSupabase(message);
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

export async function listMyActiveDeliveryOrders(
  userId: string
): Promise<CourierRpcResult<MyCourierDeliveryOrder[]>> {
  if (!userId) {
    return { ok: false, error: 'Sesioni nuk u gjet.' };
  }

  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, total_cents, created_at, status, delivery_address, delivery_lat, delivery_lng'
    )
    .eq('courier_id', userId)
    .eq('fulfillment_type', 'delivery')
    .in('status', ['ready_for_delivery', 'on_the_way'])
    .order('created_at', { ascending: false });

  if (error) {
    return { ok: false, error: shpjegoGabiminSupabase(error.message) };
  }
  return { ok: true, data: (data ?? []) as MyCourierDeliveryOrder[] };
}

export async function getCourierOrderDetail(orderId: string): Promise<CourierOrderDetailResult> {
  const [{ data: order, error: orderError }, { data: items, error: itemsError }] =
    await Promise.all([
      supabase.from('orders').select('*').eq('id', orderId).maybeSingle(),
      supabase.from('order_items').select('*').eq('order_id', orderId),
    ]);

  if (orderError || itemsError) {
    return {
      ok: false,
      error: shpjegoGabiminSupabase(orderError?.message ?? itemsError?.message ?? ''),
    };
  }
  if (!order) {
    return { ok: false, error: 'Porosia nuk u gjet.', notFound: true };
  }
  return {
    ok: true,
    order: order as OrderRow,
    items: (items ?? []) as OrderItemRow[],
  };
}

export async function claimOrder(orderId: string): Promise<CourierRpcResult<string>> {
  const { data, error } = await supabase.rpc('claim_order', { p_order_id: orderId });
  if (error) {
    return { ok: false, error: mapClaimError(error.message) };
  }
  if (!data) {
    return { ok: false, error: CLAIM_TAKEN_MESSAGE };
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