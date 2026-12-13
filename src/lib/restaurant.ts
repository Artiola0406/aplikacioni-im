import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { supabase } from '@/lib/supabase';

export type RestaurantSettings = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  hours_text: string | null;
  is_open: boolean;
};

export type RestaurantSettingsResult =
  | { ok: true; settings: RestaurantSettings }
  | { ok: false; message: string };

export async function getRestaurantSettings(): Promise<RestaurantSettingsResult> {
  const { data, error } = await supabase
    .from('restaurant_settings')
    .select('id, name, phone, address, hours_text, is_open')
    .limit(1)
    .maybeSingle();

  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  if (!data) {
    return { ok: false, message: 'Konfigurimi i restorantit nuk u gjet.' };
  }
  return { ok: true, settings: data as RestaurantSettings };
}

export async function setRestaurantOpen(
  open: boolean
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await supabase.rpc('set_restaurant_open', { p_is_open: open });
  if (error) {
    return { ok: false, message: shpjegoGabiminSupabase(error.message) };
  }
  return { ok: true };
}

export function useRestaurant() {
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await getRestaurantSettings();
    if (result.ok) {
      setSettings(result.settings);
    } else {
      setSettings(null);
      setError(result.message);
    }
    setLoading(false);
  }, []);

  const refetch = useCallback(() => {
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => void load(), 0);
      return () => clearTimeout(timer);
    }, [load])
  );

  return { settings, loading, error, refetch };
}
