import { useRestaurantSettingsContext } from '@/context/restaurant-settings-context';

export function useRestorantin() {
  const { settings, loading, saving, error, refetch, refreshSilently, saveSettings, patchSettings } =
    useRestaurantSettingsContext();

  return {
    settings,
    loading,
    saving,
    error,
    refetch,
    refreshSilently,
    saveSettings,
    patchSettings,
  };
}

/** Alias për kod ekzistues. */
export const useRestaurant = useRestorantin;