import {
  formatoGabiminSupabase,
  formatoGabiminSupabaseNgaMesazhi,
  regjistroGabiminSupabaseDev,
} from '@/lib/supabase-errors';
import { supabase } from '@/lib/supabase';
import type { CartItem, FulfillmentType, OrderItemRow, OrderRow, OrderStatus } from '@/types';

/** Të njëjtët kufij i zbaton serveri (`porosite_kufijte.sql`). */
export const MAX_CUSTOMER_NAME_LENGTH = 100;
export const MAX_INSTRUCTIONS_LENGTH = 300;
export const ORDERS_PAGE_SIZE = 30;

export type OrdersPageResult =
  | { ok: true; orders: OrderRow[]; hasMore: boolean }
  | { ok: false; error: string };

export type CreateOrderInput = {
  customer: string;
  phone: string;
  address: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  instructions?: string;
  fulfillmentType: FulfillmentType;
  items: { productId: string; quantity: number; note?: string }[];
  idempotencyKey: string;
  /** Për mesazhe gabimi (emër produkti në shportë). */
  cartItems?: CartItem[];
};

export type CreateOrderResult =
  | { ok: true; orderId: string }
  /** `uncertain`: serveri nuk u përgjigj, prandaj porosia mund të jetë regjistruar. */
  | { ok: false; error: string; uncertain: boolean };

export type FindOrderResult =
  | { ok: true; orderId: string | null }
  | { ok: false; error: string };

export type OrdersResult =
  | { ok: true; orders: OrderRow[] }
  | { ok: false; error: string };

export type PendingOrdersResult =
  | { ok: true; orders: OrderRow[]; total: number }
  | { ok: false; error: string };

export type OrderResult =
  | { ok: true; order: OrderRow; items: OrderItemRow[] }
  /** `notFound`: porosia nuk ekziston ose nuk lejohet më; të dhënat duhen hequr nga ekrani. */
  | { ok: false; error: string; notFound?: boolean };

export type OrderActionResult =
  | { ok: true; orderId: string }
  | { ok: false; error: string };

function shnderrOGabiminPostgres(message: string, items?: CartItem[]): string {
  const normalized = message.toLocaleLowerCase('sq');

  if (normalized.includes('restoranti') && normalized.includes('mbyll')) {
    return 'Restoranti është mbyllur. Provo përsëri kur të hapet.';
  }
  if (normalized.includes('porosia minimale') || normalized.includes('minimum')) {
    return 'Porosia minimale është 5.00 €.';
  }
  if (normalized.includes('produkti') && normalized.includes('nuk është i disponueshëm')) {
    const unavailableItem = items?.find(item =>
      normalized.includes(item.id.toLocaleLowerCase('sq'))
    );
    if (unavailableItem) {
      return `Produkti "${unavailableItem.name}" nuk është më i disponueshëm. Hiqe nga shporta dhe provo përsëri.`;
    }
    return 'Një produkt në shportë nuk është më i disponueshëm. Hiqe nga shporta dhe provo përsëri.';
  }
  if (normalized.includes('emri i klientit')) return 'Emri duhet të ketë të paktën 2 karaktere.';
  if (normalized.includes('numri i telefonit') || normalized.includes('043, 044')) {
    return 'Numri duhet të ketë 9 shifra dhe të fillojë me 043, 044, 045, 048 ose 049.';
  }
  if (normalized.includes('adresa e dorëzimit')) return 'Adresa duhet të ketë të paktën 5 karaktere.';
  if (normalized.includes('jashtë kosovës')) {
    return 'Lokacioni i dërgesës duhet të jetë brenda Kosovës.';
  }
  if (normalized.includes('lokacioni i dorëzimit') || normalized.includes('në hartë')) {
    return 'Zgjidh adresën e dërgesës në hartë para se të konfirmosh porosinë.';
  }
  if (normalized.includes('koordinatat e dorëzimit')) {
    return 'Koordinatat e dërgesës nuk janë të vlefshme për këtë lloj porosie.';
  }
  if (normalized.includes('duhet të jesh i kyçur')) return 'Hyr për të përfunduar porosinë.';
  if (normalized.includes('shporta është bosh')) return 'Shporta është bosh. Shto produkte para se të porositësh.';
  if (normalized.includes('artikull i pavlefshëm')) return 'Një artikull në shportë nuk është i vlefshëm.';
  if (normalized.includes('totali i porosisë')) return 'Totali i porosisë nuk është i vlefshëm.';
  if (normalized.includes('çmimi i produktit')) {
    return 'Një produkt në shportë nuk ka çmim të vlefshëm në sistem. Kontakto restorantin ose hiqe nga shporta.';
  }
  if (normalized.includes('nuk mund të lirohet')) {
    return 'Kjo porosi nuk mund të lirohet nga korrieri. Rifresko dhe provo përsëri.';
  }
  if (normalized.includes('anulohet')) return 'Kjo porosi nuk mund të anulohet nga ky status.';
  if (normalized.includes('nur lejohet') || normalized.includes('nuk lejohet')) {
    return 'Ky ndryshim statusi nuk lejohet.';
  }

  return formatoGabiminSupabaseNgaMesazhi(message);
}

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  try {
    const payload = {
      p_items: input.items.map(item => ({
        product_id: item.productId,
        quantity: item.quantity,
        note: item.note?.trim() || null,
      })),
      p_customer_name: input.customer.trim(),
      p_customer_phone: input.phone.trim(),
      p_delivery_address: input.fulfillmentType === 'delivery' ? input.address.trim() : null,
      p_delivery_instructions: input.instructions?.trim() || null,
      p_fulfillment_type: input.fulfillmentType,
      p_idempotency_key: input.idempotencyKey,
      p_delivery_lat:
        input.fulfillmentType === 'delivery' && input.deliveryLat != null ? input.deliveryLat : null,
      p_delivery_lng:
        input.fulfillmentType === 'delivery' && input.deliveryLng != null ? input.deliveryLng : null,
    };

    const { data, error } = await supabase.rpc('create_order', payload);
    if (error) {
      regjistroGabiminSupabaseDev('create_order', error);
      const mesazh = formatoGabiminSupabase(error);
      return {
        ok: false,
        error: shnderrOGabiminPostgres(mesazh, input.cartItems),
        uncertain: !error.code,
      };
    }
    if (!data) {
      return { ok: false, error: 'Porosia nuk u krijua. Provo përsëri.', uncertain: true };
    }
    return { ok: true, orderId: String(data) };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gabim i papritur në rrjet.';
    return { ok: false, error: shnderrOGabiminPostgres(message), uncertain: true };
  }
}

/** Kontrollon nëse një tentativë pa përgjigje e ka krijuar porosinë. */
export async function findMyOrderByKey(
  userId: string,
  idempotencyKey: string
): Promise<FindOrderResult> {
  const { data, error } = await supabase
    .from('orders')
    .select('id')
    .eq('user_id', userId)
    .eq('idempotency_key', idempotencyKey)
    .maybeSingle();
  if (error) {
    regjistroGabiminSupabaseDev('findMyOrderByKey', error);
    return { ok: false, error: formatoGabiminSupabase(error) };
  }
  return { ok: true, orderId: data ? String(data.id) : null };
}

export type CreateOrderFromCartInput = {
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  deliveryInstructions?: string;
  fulfillmentType?: FulfillmentType;
  idempotencyKey: string;
};

export async function createOrderFromCart(
  input: CreateOrderFromCartInput
): Promise<CreateOrderResult> {
  return createOrder({
    customer: input.customerName,
    phone: input.customerPhone,
    address: input.deliveryAddress,
    deliveryLat: input.deliveryLat,
    deliveryLng: input.deliveryLng,
    instructions: input.deliveryInstructions,
    fulfillmentType: input.fulfillmentType ?? 'delivery',
    items: input.items.map(item => ({
      productId: item.id,
      quantity: item.quantity,
      note: item.note,
    })),
    idempotencyKey: input.idempotencyKey,
    cartItems: input.items,
  });
}

export async function cancelMyOrder(id: string): Promise<OrderActionResult> {
  const { data, error } = await supabase.rpc('cancel_my_order', { p_order_id: id });
  if (error) {
    regjistroGabiminSupabaseDev('cancel_my_order', error);
    return { ok: false, error: shnderrOGabiminPostgres(error.message) };
  }
  if (!data) return { ok: false, error: 'Porosia nuk u anulua.' };
  return { ok: true, orderId: String(data) };
}

export async function adminSetOrderStatus(
  id: string,
  status: OrderStatus
): Promise<OrderActionResult> {
  const { data, error } = await supabase.rpc('admin_set_order_status', {
    p_order_id: id,
    p_new_status: status,
  });
  if (error) {
    regjistroGabiminSupabaseDev('admin_set_order_status', error);
    return { ok: false, error: shnderrOGabiminPostgres(error.message) };
  }
  if (!data) return { ok: false, error: 'Statusi nuk u përditësua.' };
  return { ok: true, orderId: String(data) };
}

/** Liron porosinë nga korrieri: kthehet te «Gati», që ta marrë një tjetër ose ta anulojë admini. */
export async function adminReleaseOrder(id: string): Promise<OrderActionResult> {
  const { data, error } = await supabase.rpc('admin_release_order', { p_order_id: id });
  if (error) {
    regjistroGabiminSupabaseDev('admin_release_order', error);
    return { ok: false, error: shnderrOGabiminPostgres(error.message) };
  }
  if (!data) return { ok: false, error: 'Porosia nuk u lirua.' };
  return { ok: true, orderId: String(data) };
}

/** Filtri duhet edhe me RLS: admini ka të drejtë t'i lexojë të gjitha porositë. */
export async function getMyOrders(
  userId: string,
  limit: number = ORDERS_PAGE_SIZE
): Promise<OrdersPageResult> {
  // Një rresht më shumë tregon nëse ka edhe porosi të tjera.
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit + 1);
  if (error) {
    regjistroGabiminSupabaseDev('getMyOrders', error);
    return { ok: false, error: formatoGabiminSupabase(error) };
  }
  const rows = (data ?? []) as OrderRow[];
  return { ok: true, orders: rows.slice(0, limit), hasMore: rows.length > limit };
}

/** Porositë për panelin e adminit: të hapurat të gjitha, të përfunduarat deri në `completedLimit`. */
export async function getAdminOrders(completedLimit: number): Promise<OrdersPageResult> {
  const [open, completed] = await Promise.all([
    supabase
      .from('orders')
      .select('*')
      .in('status', ['pending', 'preparing', 'ready_for_delivery', 'on_the_way'])
      .order('created_at', { ascending: false }),
    supabase
      .from('orders')
      .select('*')
      .in('status', ['delivered', 'cancelled'])
      .order('created_at', { ascending: false })
      .limit(completedLimit + 1),
  ]);
  const error = open.error ?? completed.error;
  if (error) {
    regjistroGabiminSupabaseDev('getAdminOrders', error);
    return { ok: false, error: formatoGabiminSupabase(error) };
  }
  const done = (completed.data ?? []) as OrderRow[];
  return {
    ok: true,
    orders: [...((open.data ?? []) as OrderRow[]), ...done.slice(0, completedLimit)],
    hasMore: done.length > completedLimit,
  };
}

/** Porositë «Në pritje» për panelin e adminit, më e vjetra e para; `total` i numëron të gjitha. */
export async function getPendingOrders(limit: number): Promise<PendingOrdersResult> {
  const { data, count, error } = await supabase
    .from('orders')
    .select('*', { count: 'exact' })
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) {
    regjistroGabiminSupabaseDev('getPendingOrders', error);
    return { ok: false, error: formatoGabiminSupabase(error) };
  }
  return { ok: true, orders: (data ?? []) as OrderRow[], total: count ?? 0 };
}

export async function getOrder(id: string): Promise<OrderResult> {
  const [{ data: order, error: orderError }, { data: items, error: itemsError }] =
    await Promise.all([
      supabase.from('orders').select('*').eq('id', id).maybeSingle(),
      supabase.from('order_items').select('*').eq('order_id', id),
    ]);
  if (orderError || itemsError) {
    return {
      ok: false,
      error: formatoGabiminSupabase(orderError ?? itemsError ?? undefined),
    };
  }
  if (!order) return { ok: false, error: 'Porosia nuk u gjet.', notFound: true };
  return {
    ok: true,
    order: order as OrderRow,
    items: (items ?? []) as OrderItemRow[],
  };
}
