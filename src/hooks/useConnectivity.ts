import * as Network from 'expo-network';
import { useCallback, useMemo } from 'react';

export function useConnectivity() {
  const state = Network.useNetworkState();

  const refresh = useCallback(async () => {
    await Network.getNetworkStateAsync();
  }, []);

  const isConnected = state.isConnected !== false;
  const isInternetReachable = state.isInternetReachable;
  const isOnline = isConnected && isInternetReachable !== false;

  return useMemo(
    () => ({
      isOnline,
      isConnected,
      isInternetReachable,
      refresh,
    }),
    [isOnline, isConnected, isInternetReachable, refresh]
  );
}