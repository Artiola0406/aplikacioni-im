import * as Location from 'expo-location';
import { Linking } from 'react-native';

import { isInKosovo } from '@/lib/lokacioni/kosova';

export type GpsFailureCode =
  | 'denied'
  | 'services_disabled'
  | 'timeout'
  | 'outside_kosovo'
  | 'unavailable';

export type GpsResult =
  | { ok: true; lat: number; lng: number }
  | { ok: false; code: GpsFailureCode; message: string; canOpenSettings?: boolean };

const GPS_TIMEOUT_MS = 15_000;

export function openLocationSettings(): void {
  void Linking.openSettings();
}

export async function gjejVendndodhjenTime(): Promise<GpsResult> {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return {
        ok: false,
        code: 'services_disabled',
        message: 'Vendndodhja është e fikur në pajisje. Aktivizoje te Cilësimet ose zgjidh adresën manualisht në hartë.',
        canOpenSettings: true,
      };
    }

    const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
    if (status !== Location.PermissionStatus.GRANTED) {
      const blocked = status === Location.PermissionStatus.DENIED && canAskAgain === false;
      return {
        ok: false,
        code: 'denied',
        message: blocked
          ? 'Leja për vendndodhjen është refuzuar. Hap Cilësimet për ta aktivizuar, ose zgjidh adresën në hartë.'
          : 'Leja për vendndodhjen u refuzua. Mund ta zgjedhësh adresën manualisht në hartë.',
        canOpenSettings: true,
      };
    }

    const position = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('timeout')), GPS_TIMEOUT_MS);
      }),
    ]);

    const lat = position.coords.latitude;
    const lng = position.coords.longitude;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return {
        ok: false,
        code: 'unavailable',
        message: 'Vendndodhja nuk u lexua. Provo përsëri ose zgjidh adresën në hartë.',
      };
    }

    if (!isInKosovo(lat, lng)) {
      return {
        ok: false,
        code: 'outside_kosovo',
        message: 'Vendndodhja jote është jashtë Kosovës. Zgjidh adresën e dërgesës në hartë.',
      };
    }

    return { ok: true, lat, lng };
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message === 'timeout') {
      return {
        ok: false,
        code: 'timeout',
        message: 'Gjetja e vendndodhjes zgjati shumë. Provo përsëri ose zgjidh adresën në hartë.',
      };
    }
    return {
      ok: false,
      code: 'unavailable',
      message: 'Vendndodhja nuk u gjet. Kontrollo lidhjen dhe provo përsëri, ose zgjidh adresën në hartë.',
    };
  }
}