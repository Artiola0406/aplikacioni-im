export function formatEuro(cents: number): string {
  const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
  return `${(safeCents / 100).toFixed(2)} €`;
}

/** Kompatibilitet për skedarët që ende përdorin emrin e vjetër. */
export function formatMoney(cents: number): string {
  return formatEuro(cents);
}

/** Dërgesa pa pagesë shkruhet "Falas", jo "0.00 €". */
export function formatDeliveryFee(cents: number): string {
  return cents === 0 ? 'Falas' : formatEuro(cents);
}
