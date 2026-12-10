import { useCallback, useEffect, useState } from 'react';

import { useSesioni } from '@/auth/sesioni';
import { supabase } from '@/lib/supabase';
import type { Profile, UserRole } from '@/types';

type ProfileState = {
  profile: Profile | null;
  role: UserRole | null;
  isAdmin: boolean;
  isCourier: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => void;
};

const VALID_ROLES: UserRole[] = ['customer', 'restaurant_admin', 'driver'];

function parseProfileRole(raw: string): UserRole | null {
  return VALID_ROLES.includes(raw as UserRole) ? (raw as UserRole) : null;
}

export function useProfile(): ProfileState {
  const { user, session, loading: sessionLoading } = useSesioni();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const refresh = useCallback(() => setAttempt(v => v + 1), []);

  useEffect(() => {
    let active = true;

    async function load() {
      if (sessionLoading) {
        return;
      }
      if (!session || !user) {
        if (active) {
          setProfile(null);
          setError(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setError(null);
      const { data, error: dbError } = await supabase
        .from('profiles')
        .select('id, role, full_name')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (dbError) {
        setProfile(null);
        setError(dbError.message);
        setLoading(false);
        return;
      }

      if (!data) {
        setProfile(null);
        setError(
          'Nuk u gjet rreshti i profilit për llogarinë tënde. Kontrollo që trigger-i i regjistrimit është aktiv në Supabase.'
        );
        setLoading(false);
        return;
      }

      const row = data as { id: string; role: string; full_name: string | null };
      const role = parseProfileRole(row.role);
      if (!role) {
        setProfile(null);
        setError(`Roli "${row.role}" nuk është i vlefshëm. Duhet një nga: customer, restaurant_admin, driver.`);
        setLoading(false);
        return;
      }

      setProfile({
        id: row.id,
        role,
        full_name: row.full_name,
        phone: null,
      });
      setError(null);
      setLoading(false);
    }

    void load();
    return () => {
      active = false;
    };
  }, [session, sessionLoading, user, attempt]);

  const role = profile?.role ?? null;
  return {
    profile,
    role,
    isAdmin: role === 'restaurant_admin',
    isCourier: role === 'driver',
    loading: sessionLoading || loading,
    error,
    refresh,
  };
}