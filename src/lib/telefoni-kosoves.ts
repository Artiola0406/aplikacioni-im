const PREFIKS_LEJUAR = ['043', '044', '045', '048', '049'] as const;

export const GJATESIA_TELEFON_KOSOVE = 9;

export const MESAZH_TELEFON_I_PAVLEFSHEM =
  'Numri duhet të ketë 9 shifra dhe të fillojë me 043, 044, 045, 048 ose 049.';

/** Hiq çdo karakter që s’është shifër. */
export function pastroNumrinTelefonit(value: string): string {
  return value.replace(/\D/g, '').slice(0, GJATESIA_TELEFON_KOSOVE);
}

export function validoNumrinEKosoves(digits: string): boolean {
  if (digits.length !== GJATESIA_TELEFON_KOSOVE) return false;
  const prefix = digits.slice(0, 3);
  return (PREFIKS_LEJUAR as readonly string[]).includes(prefix);
}

export function validoNumrinEKosovesNgaTekst(value: string): boolean {
  const digits = pastroNumrinTelefonit(value);
  return validoNumrinEKosoves(digits);
}

export function mesazhGabimiTelefonit(value: string): string | undefined {
  const digits = pastroNumrinTelefonit(value);
  if (digits.length === 0) return undefined;
  if (!validoNumrinEKosoves(digits)) return MESAZH_TELEFON_I_PAVLEFSHEM;
  return undefined;
}