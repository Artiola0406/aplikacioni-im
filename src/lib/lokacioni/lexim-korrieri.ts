import type { LatLng } from '@/lib/lokacioni/kosova';
import { supabase } from '@/lib/supabase';

export type LeximPozicioniRezultati =
  | { ok: true; pin: LatLng | null }
  | { ok: false; error: string };

function rowToPin(row: { latitude: number; longitude: number } | null): LatLng | null {
  if (!row) return null;
  const { latitude, longitude } = row;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }
  return { lat: latitude, lng: longitude };
}

export async function lexoPozicioninKorrierit(orderId: string): Promise<LeximPozicioniRezultati> {
  const { data, error } = await supabase
    .from('courier_locations')
    .select('latitude, longitude')
    .eq('order_id', orderId)
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, pin: rowToPin(data) };
}