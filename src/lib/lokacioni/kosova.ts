export type LatLng = { lat: number; lng: number };

export const KOSOVA_BOUNDS = {
  west: 19.95,
  south: 41.8,
  east: 21.85,
  north: 43.32,
} as const;

export const KOSOVA_CENTER: LatLng & { lng: number } = {
  lng: 20.9,
  lat: 42.6,
};

export const KOSOVA_DEFAULT_ZOOM = 7.5;
export const KOSOVA_MIN_ZOOM = 7;

/** Kufijtë për MapLibre maxBounds: [[west, south], [east, north]] (lng, lat). */
export function kosovaBoundsLngLat(): [[number, number], [number, number]] {
  const { west, south, east, north } = KOSOVA_BOUNDS;
  return [
    [west, south],
    [east, north],
  ];
}

export function isInKosovo(lat: number, lng: number): boolean {
  const { south, north, west, east } = KOSOVA_BOUNDS;
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

/** Filter rect për Geoapify: minLon,minLat,maxLon,maxLat */
export function kosovaRectFilter(): string {
  const { west, south, east, north } = KOSOVA_BOUNDS;
  return `rect:${west},${south},${east},${north}`;
}