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
import { AppState } from 'react-native';

import { meMbrojtje } from '@/lib/me-mbrojtje';
import {
  getRestaurantSettings,
  updateRestaurantSettings,
  validateRestaurantSettingsSave,
  type RestaurantSettings,
  type RestaurantSettingsSaveInput,
} from '@/lib/restaurant';
import { CELESI_RESTORANTIT, lexoLokalisht, ruajLokalisht } from '@/lib/ruajtja-lokale';

const POLL_MS = 60_000;

type SaveSettingsResult = { ok: true } | { ok: false; error: string };

type RestaurantSettingsContextValue = {
  settings: RestaurantSettings | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refetch: () => void;
  /** Rifreskim pa spinner; kur dështon, mbeten të dhënat e fundit. */
  refreshSilently: () => void;
  saveSettings: (input: RestaurantSettingsSaveInput) => Promise<SaveSettingsResult>;
  patchSettings: (patch: Partial<RestaurantSettings>) => void;
};

const RestaurantSettingsContext = createContext<RestaurantSettingsContextValue | null>(null);

export function RestaurantSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Një përgjigje e vonuar nuk duhet ta mbishkruajë një ndryshim më të ri.
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    await meMbrojtje(
      async () => {
        const result = await getRestaurantSettings();
        if (requestId !== requestIdRef.current) return;
        if (result.ok) {
          setSettings(result.settings);
          void ruajLokalisht(CELESI_RESTORANTIT, result.settings);
        } else {
          const teRuajtura = await lexoLokalisht<RestaurantSettings>(CELESI_RESTORANTIT);
          if (requestId !== requestIdRef.current) return;
          setSettings(teRuajtura);
          setError(teRuajtura ? null : result.message);
        }
      },
      { onGabim: setError, onFund: () => setLoading(false) }
    );
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const refreshSilently = useCallback(() => {
    void (async () => {
      const requestId = requestIdRef.current;
      const result = await getRestaurantSettings();
      if (!result.ok || requestId !== requestIdRef.current) return;
      setSettings(result.settings);
      setError(null);
      void ruajLokalisht(CELESI_RESTORANTIT, result.settings);
    })();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refreshSilently();
    }, POLL_MS);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refreshSilently();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [refreshSilently]);

  const refetch = useCallback(() => {
    void load();
  }, [load]);

  const patchSettings = useCallback((patch: Partial<RestaurantSettings>) => {
    requestIdRef.current += 1;
    setSettings(current => (current ? { ...current, ...patch } : current));
  }, []);

  const saveSettings = useCallback(
    async (input: RestaurantSettingsSaveInput): Promise<SaveSettingsResult> => {
      const validation = validateRestaurantSettingsSave(input);
      if (!validation.ok) {
        return { ok: false, error: validation.error };
      }

      setSaving(true);
      let failure: string | null = null;
      await meMbrojtje(
        async () => {
          const result = await updateRestaurantSettings(validation.payload);
          if (!result.ok) failure = result.message;
        },
        {
          onGabim: message => {
            failure = message;
          },
          onFund: () => setSaving(false),
        }
      );
      if (failure !== null) return { ok: false, error: failure };

      requestIdRef.current += 1;
      setSettings(current =>
        current
          ? {
              ...current,
              name: validation.payload.name,
              phone: validation.payload.phone,
              address: validation.payload.address,
              hours_text: validation.payload.hours_text,
            }
          : current
      );
      return { ok: true };
    },
    []
  );

  const value = useMemo(
    () => ({
      settings,
      loading,
      saving,
      error,
      refetch,
      refreshSilently,
      saveSettings,
      patchSettings,
    }),
    [settings, loading, saving, error, refetch, refreshSilently, saveSettings, patchSettings]
  );

  return (
    <RestaurantSettingsContext.Provider value={value}>{children}</RestaurantSettingsContext.Provider>
  );
}

export function useRestaurantSettingsContext(): RestaurantSettingsContextValue {
  const ctx = useContext(RestaurantSettingsContext);
  if (!ctx) {
    throw new Error('useRestorantin duhet përdorur brenda RestaurantSettingsProvider.');
  }
  return ctx;
}