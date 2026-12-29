import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { shpjegoGabiminSupabase } from '@/auth/hyrja';
import { useSesioni } from '@/auth/sesioni';
import {
  MESAZH_TELEFON_I_PAVLEFSHEM,
  pastroNumrinTelefonit,
  validoNumrinEKosovesNgaTekst,
} from '@/lib/telefoni-kosoves';
import { meMbrojtje } from '@/lib/me-mbrojtje';
import { CELESI_PROFILIT, lexoLokalisht, ruajLokalisht } from '@/lib/ruajtja-lokale';
import { supabase } from '@/lib/supabase';
import type { Profile, UserRole } from '@/types';

export type UserProfile = Profile & {
  default_address: string | null;
  saved_lat: number | null;
  saved_lng: number | null;
  saved_address: string | null;
  notifications_enabled: boolean;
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

type ProfileContextValue = {
  profile: UserProfile | null;
  role: UserRole | null;
  isAdmin: boolean;
  isCourier: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refresh: () => void;
  saveProfile: (input: ProfileSaveInput) => Promise<SaveProfileResult>;
  patchProfile: (
    patch: Partial<
      Pick<
        UserProfile,
        | 'full_name'
        | 'phone'
        | 'default_address'
        | 'saved_lat'
        | 'saved_lng'
        | 'saved_address'
        | 'notifications_enabled'
      >
    >
  ) => void;
};

const VALID_ROLES: UserRole[] = ['customer', 'restaurant_admin', 'driver'];

const ProfileContext = createContext<ProfileContextValue | null>(null);

function parseProfileRole(raw: string): UserRole | null {
  return VALID_ROLES.includes(raw as UserRole) ? (raw as UserRole) : null;
}

export function validateProfileSave(input: ProfileSaveInput): ProfileValidationResult {
  const full_name = input.full_name.trim();
  const phoneDigits = pastroNumrinTelefonit(input.phone);
  const addressRaw = input.default_address.trim();

  if (Array.from(full_name).length < 2) {
    return { ok: false, error: 'Emri duhet të ketë të paktën 2 karaktere.' };
  }

  if (!validoNumrinEKosovesNgaTekst(phoneDigits)) {
    return { ok: false, error: MESAZH_TELEFON_I_PAVLEFSHEM };
  }

  if (addressRaw.length > 0 && Array.from(addressRaw).length < 5) {
    return { ok: false, error: 'Adresa duhet të ketë të paktën 5 karaktere.' };
  }

  return {
    ok: true,
    payload: {
      full_name,
      phone: phoneDigits,
      default_address: addressRaw.length > 0 ? addressRaw : null,
    },
  };
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user, session, loading: sessionLoading } = useSesioni();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const loadedUserIdRef = useRef<string | null>(null);

  const refresh = useCallback(() => setAttempt(v => v + 1), []);

  const patchProfile = useCallback(
    (
      patch: Partial<
        Pick<
          UserProfile,
          | 'full_name'
          | 'phone'
          | 'default_address'
          | 'saved_lat'
          | 'saved_lng'
          | 'saved_address'
          | 'notifications_enabled'
        >
      >
    ) => {
      setProfile(current => (current ? { ...current, ...patch } : current));
    },
    []
  );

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
      let failure: string | null = null;
      await meMbrojtje(
        async () => {
          const { error: dbError } = await supabase
            .from('profiles')
            .update(validated.payload)
            .eq('id', user.id);
          if (dbError) failure = shpjegoGabiminSupabase(dbError.message);
        },
        {
          onGabim: message => {
            failure = message;
          },
          onFund: () => setSaving(false),
        }
      );
      if (failure !== null) return { ok: false, error: failure };

      setProfile(current =>
        current
          ? {
              ...current,
              full_name: validated.payload.full_name,
              phone: validated.payload.phone,
              default_address: validated.payload.default_address,
            }
          : current
      );

      void supabase.auth
        .updateUser({
          data: {
            full_name: validated.payload.full_name,
            phone: validated.payload.phone,
          },
        })
        .catch(() => undefined);

      refresh();
      return { ok: true };
    },
    [refresh, user]
  );

  useEffect(() => {
    let active = true;

    // Pa internet përdoret profili i fundit i të njëjtës llogari.
    async function perdorProfilinERuajtur(userId: string): Promise<boolean> {
      const iRuajtur = await lexoLokalisht<UserProfile>(CELESI_PROFILIT);
      if (!active || iRuajtur?.id !== userId) return false;
      loadedUserIdRef.current = userId;
      setProfile(iRuajtur);
      setError(null);
      setLoading(false);
      return true;
    }

    async function load() {
      if (sessionLoading) {
        return;
      }
      if (!session || !user) {
        if (active) {
          loadedUserIdRef.current = null;
          setProfile(null);
          setError(null);
          setLoading(false);
        }
        return;
      }

      // Rifreskimi i token-it nuk duhet t'i çmontojë ekranet: ngarkim i dukshëm vetëm herën e parë.
      const isRefresh = loadedUserIdRef.current === user.id;
      if (!isRefresh) {
        loadedUserIdRef.current = null;
        setLoading(true);
        setError(null);
      }
      const { data, error: dbError } = await supabase
        .from('profiles')
        .select(
          'id, role, full_name, phone, default_address, saved_lat, saved_lng, saved_address, notifications_enabled'
        )
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (dbError) {
        if (isRefresh) return;
        if (await perdorProfilinERuajtur(user.id)) return;
        if (!active) return;
        setProfile(null);
        setError(shpjegoGabiminSupabase(dbError.message));
        setLoading(false);
        return;
      }

      if (!data) {
        loadedUserIdRef.current = null;
        setProfile(null);
        setError(
          'Profili i llogarisë nuk u gjet. Provo përsëri ose kontakto restorantin.'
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
        saved_lat: number | null;
        saved_lng: number | null;
        saved_address: string | null;
        notifications_enabled: boolean | null;
      };
      const role = parseProfileRole(row.role);
      if (!role) {
        loadedUserIdRef.current = null;
        setProfile(null);
        setError('Roli i llogarisë nuk u njoh. Kontakto restorantin.');
        setLoading(false);
        return;
      }

      loadedUserIdRef.current = user.id;
      const iRi: UserProfile = {
        id: row.id,
        role,
        full_name: row.full_name,
        phone: row.phone,
        default_address: row.default_address,
        saved_lat: row.saved_lat,
        saved_lng: row.saved_lng,
        saved_address: row.saved_address,
        notifications_enabled: row.notifications_enabled !== false,
      };
      setProfile(iRi);
      void ruajLokalisht(CELESI_PROFILIT, iRi);
      setError(null);
      setLoading(false);
    }

    void meMbrojtje(load, {
      onGabim: message => {
        // Kur rifreskimi dështon, mbetet profili i fundit.
        if (!active || loadedUserIdRef.current !== null || !user) return;
        void perdorProfilinERuajtur(user.id).then(uGjet => {
          if (uGjet || !active) return;
          setProfile(null);
          setError(message);
        });
      },
      onFund: () => {
        if (active && !sessionLoading) setLoading(false);
      },
    });
    return () => {
      active = false;
    };
  }, [session, sessionLoading, user, attempt]);

  const role = profile?.role ?? null;
  const value = useMemo(
    () => ({
      profile,
      role,
      isAdmin: role === 'restaurant_admin',
      isCourier: role === 'driver',
      loading: sessionLoading || loading,
      saving,
      error,
      refresh,
      saveProfile,
      patchProfile,
    }),
    [profile, role, sessionLoading, loading, saving, error, refresh, saveProfile, patchProfile]
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfileContext(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error('useProfile duhet përdorur brenda ProfileProvider.');
  }
  return ctx;
}