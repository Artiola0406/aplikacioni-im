import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { RESTAURANT_CONFIG } from '@/config/restaurant';
import { supabase } from '@/lib/supabase';
import type { PostgrestError } from '@supabase/supabase-js';
import {
  productListSelect,
  productRowToMenuItem,
  type ProductRow,
} from '@/types/product';
import type { Product } from '@/types';

export type ProductsResult =
  | { ok: true; items: Product[] }
  | { ok: false; message: string };

export type ProductResult =
  | { ok: true; item: Product }
  | { ok: false; message: string };

export type CategoriesResult =
  | { ok: true; categories: string[] }
  | { ok: false; message: string };

export type MutationResult =
  | { ok: true; id?: string }
  | { ok: false; message: string };

/** Të dhënat e normalizuara për krijim/përditësim produkti. */
export type ProductUpsertInput = {
  name: string;
  description: string;
  ingredients: string;
  priceCents: number;
  category: string;
  imageUrl: string | null;
  isAvailable: boolean;
  isOffer: boolean;
  offerPriceCents: number | null;
};

export function parseEuroToCents(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (!normalized) return null;
  const euros = Number(normalized);
  if (!Number.isFinite(euros) || euros <= 0) return null;
  return Math.round(euros * 100);
}

export function centsToEuroInput(cents: number): string {
  if (!Number.isFinite(cents)) return '';
  return (cents / 100).toFixed(2);
}

export function isValidImageUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  try {
    const u = new URL(v);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function logSupabaseProductsError(context: string, error: PostgrestError): void {
  if (__DEV__) {
    console.warn(`[products:${context}]`, error.message, error.code, error.details);
  }
}

function normalizeAdminImageUrl(imageUrl: string | undefined): string | null {
  const trimmed = imageUrl?.trim() ?? '';
  const placeholder = RESTAURANT_CONFIG.productImagePlaceholder.trim();
  if (!trimmed || trimmed === placeholder) return null;
  return trimmed;
}

export function productToUpsertInput(product: Product): ProductUpsertInput {
  return {
    name: product.name,
    description: product.description,
    ingredients: product.ingredients,
    priceCents: product.priceCents,
    category: product.category,
    imageUrl: normalizeAdminImageUrl(product.imageUrl),
    isAvailable: product.isAvailable,
    isOffer: product.isOffer,
    offerPriceCents: product.offerPriceCents,
  };
}

function buildDbRow(input: ProductUpsertInput): Record<string, unknown> {
  const priceEuros = input.priceCents / 100;
  return {
    name: input.name.trim(),
    description: input.description.trim(),
    ingredients: input.ingredients.trim() || null,
    category: input.category.trim(),
    image_url: input.imageUrl?.trim() || null,
    is_available: input.isAvailable,
    is_offer: input.isOffer,
    offer_price_cents: input.isOffer ? input.offerPriceCents : null,
    price: priceEuros,
    price_cents: input.priceCents,
  };
}

export async function listAvailableProducts(): Promise<ProductsResult> {
  const { data, error } = await supabase
    .from('products')
    .select(productListSelect)
    .eq('is_available', true)
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    logSupabaseProductsError('listAvailableProducts', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }

  const rows = (data ?? []) as ProductRow[];
  return { ok: true, items: rows.map(productRowToMenuItem) };
}

/** Produktet aktuale të shportës; ato që mungojnë nuk janë më në shitje. */
export async function listProductsByIds(ids: string[]): Promise<ProductsResult> {
  const { data, error } = await supabase.from('products').select(productListSelect).in('id', ids);

  if (error) {
    logSupabaseProductsError('listProductsByIds', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }

  const rows = (data ?? []) as ProductRow[];
  return { ok: true, items: rows.map(productRowToMenuItem) };
}

/** Të gjithë produktet për panelin e adminit. */
export async function listAdminProducts(): Promise<ProductsResult> {
  const { data, error } = await supabase
    .from('products')
    .select(productListSelect)
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (error) {
    logSupabaseProductsError('listAdminProducts', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }

  const rows = (data ?? []) as ProductRow[];
  return { ok: true, items: rows.map(productRowToMenuItem) };
}

export async function listProductCategories(): Promise<CategoriesResult> {
  const result = await listAdminProducts();
  if (!result.ok) {
    return { ok: false, message: result.message };
  }
  const set = new Set<string>();
  result.items.forEach(item => {
    if (item.category.trim()) set.add(item.category.trim());
  });
  return { ok: true, categories: Array.from(set).sort((a, b) => a.localeCompare(b, 'sq')) };
}

export async function getProductById(id: string): Promise<ProductResult> {
  const { data, error } = await supabase
    .from('products')
    .select(productListSelect)
    .eq('id', id)
    .eq('is_available', true)
    .maybeSingle();

  if (error) {
    logSupabaseProductsError('getProductById', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  if (!data) {
    return { ok: false, message: 'Produkti nuk u gjet ose nuk është i disponueshëm.' };
  }

  return { ok: true, item: productRowToMenuItem(data as ProductRow) };
}

/** Detaj produkti për admin (edhe i padisponueshëm). */
export async function getAdminProductById(id: string): Promise<ProductResult> {
  const { data, error } = await supabase
    .from('products')
    .select(productListSelect)
    .eq('id', id)
    .maybeSingle();

  if (error) {
    logSupabaseProductsError('getAdminProductById', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  if (!data) {
    return { ok: false, message: 'Produkti nuk u gjet.' };
  }

  return { ok: true, item: productRowToMenuItem(data as ProductRow) };
}

export async function createProduct(input: ProductUpsertInput): Promise<MutationResult> {
  const { data, error } = await supabase
    .from('products')
    .insert(buildDbRow(input))
    .select('id')
    .single();

  if (error) {
    logSupabaseProductsError('createProduct', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }

  return { ok: true, id: data.id as string };
}

export async function updateProduct(id: string, input: ProductUpsertInput): Promise<MutationResult> {
  const { error } = await supabase.from('products').update(buildDbRow(input)).eq('id', id);

  if (error) {
    logSupabaseProductsError('updateProduct', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }

  return { ok: true, id };
}

export async function deleteProduct(id: string): Promise<MutationResult> {
  const { error } = await supabase.from('products').delete().eq('id', id);

  if (error) {
    logSupabaseProductsError('deleteProduct', error);
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }

  return { ok: true };
}