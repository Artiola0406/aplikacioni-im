import type { PostgrestError } from '@supabase/supabase-js';

type SupabaseLikeError = {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
};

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

function mesazhPaLeje(message: string): boolean {
  const n = message.toLowerCase();
  return (
    n.includes('permission denied') ||
    n.includes('row-level security') ||
    n.includes('not allowed') ||
    n.includes('jwt')
  );
}

/** Për PostgREST / RPC: mesazh i lexueshëm në shqip, pa fshirje të plotë të error.message. */
export function formatoGabiminSupabase(error: PostgrestError | SupabaseLikeError | null | undefined): string {
  if (!error) {
    return 'Ndodhi një gabim gjatë komunikimit me Supabase. Provo përsëri.';
  }

  const message = (error.message ?? '').trim();
  const details = (error.details ?? '').trim();
  const hint = (error.hint ?? '').trim();

  if (mesazhRrjeti(message) || mesazhRrjeti(details)) {
    return 'Nuk ka lidhje me internetin. Kontrollo rrjetin dhe provo përsëri.';
  }
  if (mesazhPaLeje(message)) {
    return 'Nuk ke leje për këtë veprim. Kontrollo hyrjen dhe politikat e sigurisë.';
  }

  if (message.length > 0) {
    if (/^PGRST\d+/i.test(message) && details.length > 0) {
      return details;
    }
    if (message.startsWith('function') && message.includes('does not exist')) {
      return 'Funksioni i serverit mungon. Ekzekuto skedarin SQL të rregullimeve në Supabase.';
    }
    return message;
  }

  if (details.length > 0) return details;
  if (hint.length > 0) return hint;

  return 'Ndodhi një gabim gjatë komunikimit me Supabase. Provo përsëri.';
}

export function formatoGabiminSupabaseNgaMesazhi(message: string): string {
  return formatoGabiminSupabase({ message });
}