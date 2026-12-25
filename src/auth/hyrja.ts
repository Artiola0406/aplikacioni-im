import type { Session } from '@supabase/supabase-js';

import { fshiTokeninPushPajisjes } from '@/lib/njoftimet/token-pajisje';
import {
  eshteNderprerje,
  formatoGabiminSupabaseNgaMesazhi,
  MESAZH_I_PAPRITUR,
  MESAZH_PA_INTERNET,
  MESAZH_PA_PERGJIGJE,
} from '@/lib/supabase-errors';
import { supabase } from '@/lib/supabase';

export type RezultatiHyrjes<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function mesazhAuth(error: {
  code?: string;
  message: string;
  name?: string;
  status?: number;
}): string {
  const code = error.code?.toLowerCase() ?? '';
  const message = error.message.toLowerCase();

  if (
    code === 'invalid_credentials' ||
    message.includes('invalid login credentials') ||
    message.includes('invalid email or password')
  ) {
    return 'Email-i ose fjalëkalimi është i pasaktë.';
  }
  if (
    code === 'email_exists' ||
    code === 'user_already_exists' ||
    message.includes('already registered') ||
    message.includes('already been registered') ||
    message.includes('already exists')
  ) {
    return 'Ky email është regjistruar tashmë.';
  }
  if (
    code === 'weak_password' ||
    message.includes('password should be at least') ||
    message.includes('weak password')
  ) {
    return 'Fjalëkalimi është shumë i dobët. Zgjidh një fjalëkalim më të fortë.';
  }
  if (code === 'same_password') {
    return 'Fjalëkalimi i ri duhet të jetë i ndryshëm nga i vjetri.';
  }
  if (code === 'email_address_invalid') {
    return 'Shkruaj një adresë emaili të vlefshme.';
  }
  if (code === 'email_address_not_authorized' || message.includes('error sending')) {
    return 'Email-i nuk mund të dërgohet tani. Provo më vonë ose kontakto restorantin.';
  }
  if (code.startsWith('over_') || error.status === 429) {
    return 'Shumë përpjekje. Prit pak dhe provo përsëri.';
  }
  if (
    code === 'otp_expired' ||
    code === 'token_expired' ||
    message.includes('token has expired') ||
    message.includes('otp expired')
  ) {
    return 'Kodi është i pasaktë ose ka skaduar. Kontrollo kodin ose kërko një të ri.';
  }
  if (
    code === 'invalid_otp' ||
    code === 'otp_disabled' ||
    message.includes('invalid token') ||
    message.includes('invalid otp')
  ) {
    return 'Kodi është i pasaktë. Kontrollo kodin dhe provo përsëri.';
  }
  if (eshteNderprerje(message)) return MESAZH_PA_PERGJIGJE;
  if (error.name === 'AuthRetryableFetchError' && error.status) return MESAZH_PA_PERGJIGJE;
  if (/network|fetch|offline|timeout|connection/.test(message)) return MESAZH_PA_INTERNET;

  return MESAZH_I_PAPRITUR;
}

function gabimiIPanjohur(error: unknown): string {
  return mesazhAuth({
    message: error instanceof Error ? error.message : 'unknown error',
  });
}

export async function regjistrohu(
  email: string,
  password: string,
  emriPlote: string,
  telefoni?: string
): Promise<RezultatiHyrjes<Session>> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: emriPlote.trim(),
          phone: telefoni?.trim() || null,
        },
      },
    });

    if (error) return { ok: false, error: mesazhAuth(error) };
    if (!data.session) {
      return {
        ok: false,
        error: 'Regjistrimi nuk u përfundua. Provo përsëri.',
      };
    }
    return { ok: true, data: data.session };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export async function kyçu(
  email: string,
  password: string
): Promise<RezultatiHyrjes<Session>> {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) return { ok: false, error: mesazhAuth(error) };
    if (!data.session) {
      return { ok: false, error: 'Hyrja nuk u përfundua. Provo përsëri.' };
    }
    return { ok: true, data: data.session };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export async function dergoKodRikuperimi(
  email: string
): Promise<RezultatiHyrjes<void>> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) return { ok: false, error: mesazhAuth(error) };
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export async function verifikoKodRikuperimi(
  email: string,
  token: string
): Promise<RezultatiHyrjes<Session>> {
  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'recovery',
    });
    if (error) return { ok: false, error: mesazhAuth(error) };
    if (!data.session) {
      return { ok: false, error: 'Kodi nuk u verifikua. Kërko një kod të ri.' };
    }
    return { ok: true, data: data.session };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export async function caktoFjalekalimTeRi(
  password: string
): Promise<RezultatiHyrjes<void>> {
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { ok: false, error: mesazhAuth(error) };
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export async function dil(): Promise<RezultatiHyrjes<void>> {
  try {
    try {
      await fshiTokeninPushPajisjes();
    } catch {
      // dalja nuk bllokohet
    }
    const { error } = await supabase.auth.signOut();
    if (error) return { ok: false, error: mesazhAuth(error) };
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export async function fshiLlogarine(
  paraDaljes?: () => void
): Promise<RezultatiHyrjes<void>> {
  try {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      if (error.message.includes('DRIVER_HAS_ACTIVE_ORDERS')) {
        return {
          ok: false,
          error: 'Ke dërgesa aktive. Përfundoji, ose kërko nga restoranti t’i lirojë, pastaj fshije llogarinë.',
        };
      }
      return { ok: false, error: shpjegoGabiminSupabase(error.message) };
    }
    paraDaljes?.();
    const signOut = await dil();
    if (!signOut.ok) {
      return signOut;
    }
    return { ok: true, data: undefined };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export async function lexoSesioni(): Promise<RezultatiHyrjes<Session | null>> {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return { ok: false, error: mesazhAuth(error) };
    return { ok: true, data: data.session };
  } catch (error) {
    return { ok: false, error: gabimiIPanjohur(error) };
  }
}

export function shpjegoGabiminSupabase(message: string): string {
  return formatoGabiminSupabaseNgaMesazhi(message);
}
