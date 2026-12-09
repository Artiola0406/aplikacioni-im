import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { supabase } from '@/lib/supabase';
import {
  productListSelect,
  productRowToMenuItem,
  type ProductRow,
} from '@/types/product';
import type { MenuItem } from '@/types';

export type ProductsResult =
  | { ok: true; items: MenuItem[] }
  | { ok: false; message: string };

export type ProductResult =
  | { ok: true; item: MenuItem }
  | { ok: false; message: string };

export async function listAvailableProducts(): Promise<ProductsResult> {
  const { data, error } = await supabase
    .from('products')
    .select(productListSelect)
    .eq('is_available', true)
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }

  const rows = (data ?? []) as ProductRow[];
  return { ok: true, items: rows.map(productRowToMenuItem) };
}

export async function getProductById(id: string): Promise<ProductResult> {
  const { data, error } = await supabase
    .from('products')
    .select(productListSelect)
    .eq('id', id)
    .eq('is_available', true)
    .maybeSingle();

  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  if (!data) {
    return { ok: false, message: 'Produkti nuk u gjet ose nuk është i disponueshëm.' };
  }

  return { ok: true, item: productRowToMenuItem(data as ProductRow) };
}