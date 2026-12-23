import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  pastroNumrinTelefonit,
  validoNumrinEKosovesNgaTekst,
} from '@/lib/telefoni-kosoves';
import { supabase } from '@/lib/supabase';
import type { UserRole } from '@/types';

export type DriverProfilePayload = {
  full_name: string | null;
  phone: string | null;
};

export type DriverProfileValidationResult =
  | { ok: false; message: string }
  | { ok: true; payload: DriverProfilePayload };

export type CourierRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: 'driver';
};

export type CouriersResult =
  | { ok: true; couriers: CourierRow[] }
  | { ok: false; message: string };

function mapSetUserRoleError(raw: string): string {
  const normalized = raw.toUpperCase();
  if (normalized.includes('USER_NOT_FOUND')) {
    return 'Përdoruesi nuk ekziston. Duhet të regjistrohet së pari.';
  }
  if (normalized.includes('ALREADY_DRIVER')) {
    return 'Ky përdorues është tashmë korrier.';
  }
  if (normalized.includes('USER_IS_ADMIN')) {
    return 'Ky përdorues është administrator. Roli nuk ndryshohet.';
  }
  if (normalized.includes('DRIVER_HAS_ACTIVE_ORDERS')) {
    return 'Ky korrier ka dërgesë aktive. Prit ta përfundojë, ose liroje porosinë nga detajet e saj.';
  }
  if (normalized.includes('NOT_A_DRIVER')) {
    return 'Vetëm korrierët mund të hiqen nga lista.';
  }
  if (normalized.includes('INVALID_EMAIL')) {
    return 'Shkruaj një email të vlefshëm.';
  }
  if (normalized.includes('ROLE_CHANGE_FORBIDDEN') || normalized.includes('INVALID_ROLE')) {
    return 'Nuk ke leje për këtë veprim.';
  }
  return shpjegoGabiminSupabase(raw);
}

function mapUpdateDriverProfileError(raw: string): string {
  const normalized = raw.toUpperCase();
  if (normalized.includes('DRIVER_UPDATE_FORBIDDEN')) {
    return 'Nuk ke leje për këtë veprim.';
  }
  if (normalized.includes('PROFILE_NOT_FOUND')) {
    return 'Profili i korrierit nuk u gjet.';
  }
  if (normalized.includes('NOT_A_DRIVER')) {
    return 'Ky përdorues nuk është korrier.';
  }
  if (normalized.includes('INVALID_NAME')) {
    return 'Emri duhet të ketë të paktën 2 karaktere.';
  }
  if (normalized.includes('INVALID_PHONE')) {
    return MESAZH_TELEFON_I_PAVLEFSHEM;
  }
  return shpjegoGabiminSupabase(raw);
}

export function validateDriverProfileInput(
  fullName: string,
  phone: string
): DriverProfileValidationResult {
  const nameRaw = fullName.trim();
  const phoneRaw = pastroNumrinTelefonit(phone);

  if (nameRaw.length > 0 && Array.from(nameRaw).length < 2) {
    return { ok: false, message: 'Emri duhet të ketë të paktën 2 karaktere.' };
  }

  if (phoneRaw.length > 0 && !validoNumrinEKosovesNgaTekst(phoneRaw)) {
    return { ok: false, message: MESAZH_TELEFON_I_PAVLEFSHEM };
  }

  return {
    ok: true,
    payload: {
      full_name: nameRaw.length > 0 ? nameRaw : null,
      phone: phoneRaw.length > 0 ? phoneRaw : null,
    },
  };
}

export async function updateDriverProfile(
  profileId: string,
  payload: DriverProfilePayload
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await supabase.rpc('admin_update_driver_profile', {
    p_profile_id: profileId,
    p_full_name: payload.full_name ?? '',
    p_phone: payload.phone ?? '',
  });
  if (error) {
    return { ok: false, message: mapUpdateDriverProfileError(error.message) };
  }
  return { ok: true };
}

export async function findProfileIdByEmail(
  email: string
): Promise<{ ok: true; id: string } | { ok: false; message: string }> {
  const normalized = email.trim().toLowerCase();
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', normalized)
    .maybeSingle();

  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  if (!data?.id) {
    return { ok: false, message: 'Profili nuk u gjet pas shtimit.' };
  }
  return { ok: true, id: data.id };
}

export async function setUserRole(
  email: string,
  role: UserRole
): Promise<{ ok: true } | { ok: false; message: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail) {
    return { ok: false, message: 'Shkruaj email-in e përdoruesit.' };
  }

  const { error } = await supabase.rpc('set_user_role', {
    p_email: normalizedEmail,
    p_role: role,
  });
  if (error) {
    return { ok: false, message: mapSetUserRoleError(error.message) };
  }
  return { ok: true };
}

export async function listCouriers(): Promise<CouriersResult> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, phone, role')
    .eq('role', 'driver')
    .order('full_name', { ascending: true });

  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  return { ok: true, couriers: (data ?? []) as CourierRow[] };
}
