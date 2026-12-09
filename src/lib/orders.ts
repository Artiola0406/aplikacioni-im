import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { supabase } from '@/lib/supabase';
import type { CartItem } from '@/types';

export type CreateOrderInput = {
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryInstructions?: string;
  idempotencyKey: string;
};

export type CreateOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; error: string };

export async function createOrderFromCart(input: CreateOrderInput): Promise<CreateOrderResult> {
  const payload = {
    p_items: input.items.map(item => ({
      product_id: item.id,
      quantity: item.quantity,
    })),
    p_customer_name: input.customerName.trim(),
    p_customer_phone: input.customerPhone.trim(),
    p_delivery_address: input.deliveryAddress.trim(),
    p_delivery_instructions: input.deliveryInstructions?.trim() || null,
    p_idempotency_key: input.idempotencyKey,
  };

  const { data, error } = await supabase.rpc('create_order', payload);

  if (error) {
    return { ok: false, error: shpjegoGabiminSupabase(error.message) };
  }

  if (!data) {
    return { ok: false, error: 'Porosia nuk u krijua.' };
  }

  return { ok: true, orderId: String(data) };
}