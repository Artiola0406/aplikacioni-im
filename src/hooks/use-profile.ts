import { useCallback, useEffect, useState } from 'react';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  validoNumrinEKosovesNgaTekst,
} from '@/lib/telefoni-kosoves';
import { useSesioni } from '@/auth/sesioni';
import { supabase } from '@/lib/supabase';
import type { Profile, UserRole } from '@/types';

export type UserProfile = Profile & {
  default_address: string | null;
};

export type ProfileSaveInput = {
  full_name: string;
  phone: string;
  default_address: string;
};

type SaveProfileResult = { ok: true } | { ok: false; error: string };

export type ProfileSavePayload = {
  full_name: string;
  phone: string | null;
  default_address: string | null;
};

export type ProfileValidationResult =
  | { ok: false; error: string }
  | { ok: true; payload: ProfileSavePayload };

type ProfileState = {
  profile: UserProfile | null;
  role: UserRole | null;
  isAdmin: boolean;
  isCourier: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refresh: () => void;
  saveProfile: (input: ProfileSaveInput) => Promise<SaveProfileResult>;
};

const VALID_ROLES: UserRole[] = ['customer', 'restaurant_admin', 'driver'];

function parseProfileRole(raw: string): UserRole | null {
  return VALID_ROLES.includes(raw as UserRole) ? (raw as UserRole) : null;
}

export function validateProfileSave(input: ProfileSaveInput): ProfileValidationResult {
  const full_name = input.full_name.trim();
  const phoneRaw = input.phone.trim();
  const addressRaw = input.default_address.trim();

  if (Array.from(full_name).length < 2) {
    return { ok: false, error: 'Emri duhet të ketë të paktën 2 karaktere.' };
  }

  if (phoneRaw.length > 0 && !validoNumrinEKosovesNgaTekst(phoneRaw)) {
    return { ok: false, error: MESAZH_TELEFON_I_PAVLEFSHEM };
  }

  if (addressRaw.length > 0 && Array.from(addressRaw).length < 5) {
    return { ok: false, error: 'Adresa duhet të ketë të paktën 5 karaktere.' };
  }

  return {
    ok: true,
    payload: {
      full_name,
      phone: phoneRaw.length > 0 ? phoneRaw : null,
      default_address: addressRaw.length > 0 ? addressRaw : null,
    },
  };
}

export function useProfile(): ProfileState {
  const { user, session, loading: sessionLoading } = useSesioni();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const refresh = useCallback(() => setAttempt(v => v + 1), []);

  const saveProfile = useCallback(
    async (input: ProfileSaveInput): Promise<SaveProfileResult> => {
      if (!user) {
        return { ok: false, error: 'Hyr në llogari për të përditësuar profilin.' };
      }

      const validated = validateProfileSave(input);
      if (!validated.ok) {
        return validated;
      }

      setSaving(true);
      const { error: dbError } = await supabase
        .from('profiles')
        .update(validated.payload)
        .eq('id', user.id);

      setSaving(false);

      if (dbError) {
        return { ok: false, error: shpjegoGabiminSupabase(dbError.message) };
      }

      refresh();
      return { ok: true };
    },
    [refresh, user]
  );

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
        .select('id, role, full_name, phone, default_address')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (dbError) {
        setProfile(null);
        setError(shpjegoGabiminSupabase(dbError.message));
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

      const row = data as {
        id: string;
        role: string;
        full_name: string | null;
        phone: string | null;
        default_address: string | null;
      };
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
        phone: row.phone,
        default_address: row.default_address,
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
    saving,
    error,
    refresh,
    saveProfile,
  };
}