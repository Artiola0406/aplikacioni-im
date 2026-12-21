import type { PostgrestError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

export const MAX_COURIER_ACCURACY_M = 200;
export const MIN_COURIER_UPSERT_INTERVAL_MS = 4_000;
export const SIM_START_DISTANCE_M = 1_500;
export const SIM_ARRIVAL_THRESHOLD_M = 30;

export type CourierPositionPayload = {
  orderId: string;
  courierId: string;
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
};

export type CourierUpsertResult =
  | { ok: true }
  | { ok: false; rls: boolean; error: PostgrestError | null };

export function duhetInjoruarSaktesia(accuracy: number | null | undefined): boolean {
  if (accuracy == null || !Number.isFinite(accuracy)) {
    return true;
  }
  return accuracy > MAX_COURIER_ACCURACY_M;
}

export function eshteGabimRlsLokacioniKorrieri(error: PostgrestError | null | undefined): boolean {
  if (!error) return false;
  if (error.code === '42501') return true;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('row-level security') ||
    msg.includes('permission denied') ||
    msg.includes('violates row-level')
  );
}

export async function shkruajPozicioninKorrierit(
  payload: CourierPositionPayload
): Promise<CourierUpsertResult> {
  const { error } = await supabase.from('courier_locations').upsert(
    {
      order_id: payload.orderId,
      courier_id: payload.courierId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      heading: payload.heading,
      speed: payload.speed,
      accuracy: payload.accuracy,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'order_id' }
  );

  if (!error) {
    return { ok: true };
  }
  return { ok: false, rls: eshteGabimRlsLokacioniKorrieri(error), error };
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Distanca në metra (haversine). */
export function distancaNeMetra(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Pikë start simulimi ~distancaM larg destinacionit (ofset në veri). */
export function pikaFillimitSimulimi(
  destLat: number,
  destLng: number,
  distancaM: number = SIM_START_DISTANCE_M
): { lat: number; lng: number } {
  const deltaLat = distancaM / 111_000;
  return { lat: destLat + deltaLat, lng: destLng };
}

const SIM_STEP_M = 100;

/**
 * Hapi i radhës drejt qendrës; kthen pozicionin e ri ose null nëse jemi afër destinacionit.
 */
export function hapiSimulimiDrejtQendres(
  currentLat: number,
  currentLng: number,
  destLat: number,
  destLng: number
): { lat: number; lng: number } | null {
  const dist = distancaNeMetra(currentLat, currentLng, destLat, destLng);
  if (dist <= SIM_ARRIVAL_THRESHOLD_M) {
    return null;
  }

  const step = Math.min(SIM_STEP_M, dist * 0.15);
  const bearing = Math.atan2(
    toRad(destLng - currentLng) * Math.cos(toRad(destLat)),
    toRad(destLat - currentLat)
  );

  const angular = step / 6_371_000;
  const lat2 = Math.asin(
    Math.sin(toRad(currentLat)) * Math.cos(angular) +
      Math.cos(toRad(currentLat)) * Math.sin(angular) * Math.cos(bearing)
  );
  const lng2 =
    toRad(currentLng) +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angular) * Math.cos(toRad(currentLat)),
      Math.cos(angular) - Math.sin(toRad(currentLat)) * Math.sin(lat2)
    );

  return { lat: toDeg(lat2), lng: toDeg(lng2) };
}