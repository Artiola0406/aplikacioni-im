import type { PostgrestError } from '@supabase/supabase-js';

type SupabaseLikeError = {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
};

export const MESAZH_PA_INTERNET =
  'Nuk ka lidhje me internetin. Kontrollo rrjetin dhe provo përsëri.';
export const MESAZH_PA_PERGJIGJE =
  'Serveri nuk u përgjigj me kohë. Kontrollo internetin dhe provo përsëri.';
export const MESAZH_I_PAPRITUR = 'Ndodhi një gabim i papritur. Provo përsëri.';

export function regjistroGabiminSupabaseDev(kontekst: string, error: unknown): void {
  if (!__DEV__) return;
  const e = error as SupabaseLikeError;
  console.warn(`[Supabase:${kontekst}]`, {
    message: e?.message,
    code: e?.code,
    details: e?.details,
    hint: e?.hint,
  });
}

function mesazhRrjeti(message: string): boolean {
  return /network|fetch|failed to fetch|offline|timeout|connection|etimedout|enotfound/i.test(
    message
  );
}

/** Kërkesa e ndërprerë nga afati i `fetchMeTimeout`. `fetch` i Expo-s e quan «canceled», jo «abort». */
export function eshteNderprerje(message: string): boolean {
  return /abort|cancell?ed/i.test(message);
}

function mesazhPaLeje(message: string): boolean {
  return /permission denied|row-level security|not allowed/i.test(message);
}

/** Mesazhet tona në SQL janë në shqip; ato të Postgres-it janë në anglisht. */
function eshteTekstShqip(message: string): boolean {
  return /[ëç]|\bnuk\b/i.test(message);
}

function kaTermaTeknike(message: string): boolean {
  return /\b(pending|preparing|ready_for_delivery|on_the_way|delivered|delivery|pickup|customer|driver|idempotency|null)\b/i.test(
    message
  );
}

/** Për PostgREST / RPC: mesazh në shqip për përdoruesin; teksti teknik mbetet vetëm në log-un e zhvillimit. */
export function formatoGabiminSupabase(error: PostgrestError | SupabaseLikeError | null | undefined): string {
  const message = (error?.message ?? '').trim();
  const details = (error?.details ?? '').trim();

  if (eshteNderprerje(message)) return MESAZH_PA_PERGJIGJE;
  if (mesazhRrjeti(message) || mesazhRrjeti(details)) return MESAZH_PA_INTERNET;
  if (/jwt|NOT_AUTHENTICATED/i.test(message)) {
    return 'Sesioni ka skaduar. Dil nga llogaria dhe hyr përsëri.';
  }
  if (mesazhPaLeje(message)) return 'Nuk ke leje për këtë veprim.';
  if (/could not find the function|does not exist/i.test(message)) {
    return 'Ky shërbim nuk është i disponueshëm tani. Provo më vonë.';
  }
  if (eshteTekstShqip(message)) {
    return kaTermaTeknike(message)
      ? 'Ky veprim nuk lejohet në gjendjen e tanishme. Rifresko dhe provo përsëri.'
      : message;
  }

  return MESAZH_I_PAPRITUR;
}

export function formatoGabiminSupabaseNgaMesazhi(message: string): string {
  return formatoGabiminSupabase({ message });
}