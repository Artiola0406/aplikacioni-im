import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  pastroNumrinTelefonit,
  validoNumrinEKosovesNgaTekst,
} from '@/lib/telefoni-kosoves';
import { supabase } from '@/lib/supabase';

export type RestaurantSettings = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  hours_text: string | null;
  is_open: boolean;
};

export type RestaurantSettingsResult =
  | { ok: true; settings: RestaurantSettings }
  | { ok: false; message: string };

export type RestaurantSettingsSaveInput = {
  name: string;
  phone: string;
  address: string;
  hours_text: string;
};

export type RestaurantSettingsSavePayload = {
  name: string;
  phone: string;
  address: string;
  hours_text: string;
};

export type RestaurantSettingsValidationResult =
  | { ok: false; error: string }
  | { ok: true; payload: RestaurantSettingsSavePayload };

function mapRestaurantSettingsUpdateError(raw: string): string {
  const normalized = raw.toUpperCase();
  if (normalized.includes('RESTAURANT_UPDATE_FORBIDDEN')) {
    return 'Nuk ke leje për këtë veprim.';
  }
  if (normalized.includes('SETTINGS_NOT_FOUND')) {
    return 'Konfigurimi i restorantit nuk u gjet.';
  }
  if (normalized.includes('INVALID_NAME')) {
    return 'Emri duhet të ketë të paktën 2 karaktere.';
  }
  if (normalized.includes('INVALID_PHONE')) {
    return MESAZH_TELEFON_I_PAVLEFSHEM;
  }
  if (normalized.includes('INVALID_ADDRESS')) {
    return 'Adresa duhet të ketë të paktën 5 karaktere.';
  }
  if (normalized.includes('INVALID_HOURS')) {
    return 'Orari duhet të ketë të paktën 3 karaktere.';
  }
  return shpjegoGabiminSupabase(raw);
}

export function validateRestaurantSettingsSave(
  input: RestaurantSettingsSaveInput
): RestaurantSettingsValidationResult {
  const name = input.name.trim();
  const phone = pastroNumrinTelefonit(input.phone);
  const address = input.address.trim();
  const hours_text = input.hours_text.trim();

  if (Array.from(name).length < 2) {
    return { ok: false, error: 'Emri duhet të ketë të paktën 2 karaktere.' };
  }
  if (!validoNumrinEKosovesNgaTekst(phone)) {
    return { ok: false, error: MESAZH_TELEFON_I_PAVLEFSHEM };
  }
  if (Array.from(address).length < 5) {
    return { ok: false, error: 'Adresa duhet të ketë të paktën 5 karaktere.' };
  }
  if (Array.from(hours_text).length < 3) {
    return { ok: false, error: 'Orari duhet të ketë të paktën 3 karaktere.' };
  }

  return {
    ok: true,
    payload: { name, phone, address, hours_text },
  };
}

export async function getRestaurantSettings(): Promise<RestaurantSettingsResult> {
  const { data, error } = await supabase
    .from('restaurant_settings')
    .select('id, name, phone, address, hours_text, is_open')
    .limit(1)
    .maybeSingle();

  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  if (!data) {
    return { ok: false, message: 'Konfigurimi i restorantit nuk u gjet.' };
  }
  return { ok: true, settings: data as RestaurantSettings };
}

export async function updateRestaurantSettings(
  payload: RestaurantSettingsSavePayload
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await supabase.rpc('admin_update_restaurant_settings', {
    p_name: payload.name,
    p_phone: payload.phone,
    p_address: payload.address,
    p_hours_text: payload.hours_text,
  });

  if (error) {
    return { ok: false, message: mapRestaurantSettingsUpdateError(error.message) };
  }
  return { ok: true };
}

export async function setRestaurantOpen(
  open: boolean
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await supabase.rpc('set_restaurant_open', { p_is_open: open });
  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  return { ok: true };
}

export { useRestorantin, useRestaurant } from '@/hooks/use-restorantin';