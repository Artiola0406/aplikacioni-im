export type ZgjedhjaEDorezimit = {
  lat: number;
  lng: number;
  address: string;
};

let zgjedhjaCheckout: ZgjedhjaEDorezimit | null = null;

export function vendosZgjedhjenCheckout(selection: ZgjedhjaEDorezimit): void {
  zgjedhjaCheckout = {
    lat: selection.lat,
    lng: selection.lng,
    address: selection.address.trim(),
  };
}

export function lexoZgjedhjenCheckout(): ZgjedhjaEDorezimit | null {
  return zgjedhjaCheckout;
}

export function pastroZgjedhjenCheckout(): void {
  zgjedhjaCheckout = null;
}

export function zgjedhjaNgaProfili(
  savedLat: number | null | undefined,
  savedLng: number | null | undefined,
  savedAddress: string | null | undefined
): ZgjedhjaEDorezimit | null {
  const address = savedAddress?.trim() ?? '';
  if (
    savedLat == null ||
    savedLng == null ||
    !Number.isFinite(savedLat) ||
    !Number.isFinite(savedLng) ||
    address.length < 5
  ) {
    return null;
  }
  return { lat: savedLat, lng: savedLng, address };
}

export const MAX_ADDRESS_DETAIL_LENGTH = 150;
/** Kufiri i databazës (porosite_kufijte.sql). */
const MAX_DELIVERY_ADDRESS_LENGTH = 300;

/** Adresa me shkrim del e para për korrierin; adresa nga harta mbetet pas saj. */
export function ndertoAdresenEPlote(detail: string, mapAddress: string): string {
  const written = detail.trim();
  const full = written ? `${written} (në hartë: ${mapAddress.trim()})` : mapAddress.trim();
  return full.slice(0, MAX_DELIVERY_ADDRESS_LENGTH);
}
