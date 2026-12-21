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