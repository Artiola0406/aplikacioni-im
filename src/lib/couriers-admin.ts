import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { supabase } from '@/lib/supabase';
import type { UserRole } from '@/types';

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
