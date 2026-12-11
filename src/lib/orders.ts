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

function explainOrderError(message: string, items: CartItem[]): string {
  const normalized = message.toLocaleLowerCase('sq');

  if (normalized.includes('produkti') && normalized.includes('nuk është i disponueshëm')) {
    const unavailableItem = items.find(item => normalized.includes(item.id.toLocaleLowerCase('sq')));
    if (unavailableItem) {
      return `Produkti "${unavailableItem.name}" nuk është më i disponueshëm. Hiqe nga shporta dhe provo përsëri.`;
    }
    return 'Një produkt në shportë nuk është më i disponueshëm. Hiqe nga shporta dhe provo përsëri.';
  }
  if (normalized.includes('emri i klientit')) {
    return 'Emri duhet të ketë të paktën 2 karaktere.';
  }
  if (normalized.includes('numri i telefonit')) {
    return 'Telefoni duhet të përmbajë të paktën 8 shifra.';
  }
  if (normalized.includes('adresa e dorëzimit')) {
    return 'Adresa duhet të ketë të paktën 5 karaktere.';
  }
  if (normalized.includes('duhet të jesh i kyçur')) {
    return 'Hyr për të përfunduar porosinë.';
  }
  if (normalized.includes('shporta është bosh')) {
    return 'Shporta është bosh. Shto produkte para se të porositësh.';
  }
  if (normalized.includes('artikull i pavlefshëm në shportë')) {
    return 'Një artikull në shportë nuk është i vlefshëm. Kontrollo shportën dhe provo përsëri.';
  }
  if (normalized.includes('totali i porosisë është i pavlefshëm')) {
    return 'Totali i porosisë nuk është i vlefshëm. Kontrollo shportën dhe provo përsëri.';
  }

  return shpjegoGabiminSupabase(message);
}

export async function createOrderFromCart(input: CreateOrderInput): Promise<CreateOrderResult> {
  try {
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
      return { ok: false, error: explainOrderError(error.message, input.items) };
    }

    if (!data) {
      return { ok: false, error: 'Porosia nuk u krijua. Provo përsëri.' };
    }

    return { ok: true, orderId: String(data) };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gabim i papritur në rrjet.';
    return { ok: false, error: explainOrderError(message, input.items) };
  }
}