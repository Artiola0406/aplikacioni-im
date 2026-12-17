import { useRestaurantSettingsContext } from '@/context/restaurant-settings-context';

export function useRestorantin() {
  const { settings, loading, saving, error, refetch, saveSettings, patchSettings } =
    useRestaurantSettingsContext();

  return {
    settings,
    loading,
    saving,
    error,
    refetch,
    saveSettings,
    patchSettings,
  };
}

/** Alias për kod ekzistues. */
export const useRestaurant = useRestorantin;