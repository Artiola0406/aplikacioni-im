import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  getRestaurantSettings,
  updateRestaurantSettings,
  validateRestaurantSettingsSave,
  type RestaurantSettings,
  type RestaurantSettingsSaveInput,
} from '@/lib/restaurant';

type SaveSettingsResult = { ok: true } | { ok: false; error: string };

type RestaurantSettingsContextValue = {
  settings: RestaurantSettings | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refetch: () => void;
  saveSettings: (input: RestaurantSettingsSaveInput) => Promise<SaveSettingsResult>;
  patchSettings: (patch: Partial<RestaurantSettings>) => void;
};

const RestaurantSettingsContext = createContext<RestaurantSettingsContextValue | null>(null);

export function RestaurantSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const refetch = useCallback(() => {
    void load();
  }, [load]);

  const patchSettings = useCallback((patch: Partial<RestaurantSettings>) => {
    setSettings(current => (current ? { ...current, ...patch } : current));
  }, []);

  const saveSettings = useCallback(
    async (input: RestaurantSettingsSaveInput): Promise<SaveSettingsResult> => {
      const validation = validateRestaurantSettingsSave(input);
      if (!validation.ok) {
        return { ok: false, error: validation.error };
      }

      setSaving(true);
      const result = await updateRestaurantSettings(validation.payload);
      setSaving(false);

      if (!result.ok) {
        return { ok: false, error: result.message };
      }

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
      saveSettings,
      patchSettings,
    }),
    [settings, loading, saving, error, refetch, saveSettings, patchSettings]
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