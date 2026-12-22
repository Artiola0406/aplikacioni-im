import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

/** Expo Go (store client) — push i largët FCM/APNs nuk mbështetet si në build production. */
export function eshteExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

/** Simulator / emulator nuk janë pajisje fizike. */
export function eshtePajisjeFizike(): boolean {
  return Device.isDevice;
}

/** Push i largët (token FCM/APNs): vetëm build native në pajisje fizike, jo web dhe jo Expo Go. */
export function pushILargetMbeshtetet(): boolean {
  if (Platform.OS === 'web') return false;
  if (!eshtePajisjeFizike()) return false;
  if (eshteExpoGo()) return false;
  return true;
}