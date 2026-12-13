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

export async function setUserRole(
  email: string,
  role: UserRole
): Promise<{ ok: true } | { ok: false; message: string }> {
  const normalizedEmail = email.trim();
  if (!normalizedEmail) {
    return { ok: false, message: 'Shkruaj email-in e përdoruesit.' };
  }

  const { error } = await supabase.rpc('set_user_role', {
    p_email: normalizedEmail,
    p_role: role,
  });
  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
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
