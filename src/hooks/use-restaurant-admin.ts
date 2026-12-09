import { useCallback, useEffect, useState } from 'react';

import { useSesioni } from '@/auth/sesioni';
import { supabase } from '@/lib/supabase';

export function useRestaurantAdmin() {
  const { session } = useSesioni();
  const [isRestaurantAdmin, setIsRestaurantAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tick, setTick] = useState(0);

  const refetch = useCallback(() => {
    setTick(value => value + 1);
  }, []);

  useEffect(() => {
    let aktiv = true;

    async function load() {
      if (!session?.user.id) {
        if (aktiv) {
          setIsRestaurantAdmin(false);
          setChecking(false);
        }
        return;
      }

      if (aktiv) setChecking(true);

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!aktiv) return;

      setIsRestaurantAdmin(!error && data?.role === 'restaurant_admin');
      setChecking(false);
    }

    load();
    return () => {
      aktiv = false;
    };
  }, [session, tick]);

  return { isRestaurantAdmin, checking, refetch };
}