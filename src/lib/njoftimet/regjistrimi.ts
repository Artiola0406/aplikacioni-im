import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
} from 'react';
import { Alert, AppState, Platform } from 'react-native';

import { useSesioni } from '@/auth/sesioni';
import { eshteExpoGo, pushILargetMbeshtetet } from '@/lib/njoftimet/mjedisi';
import { ruajTokenPushNeSupabase } from '@/lib/njoftimet/token-pajisje';

import './foreground';

const STORAGE_DIALOG_SHFAQUR = '@porosia/njoftimet-dialog-v1';

export type PushGjendja = {
  mbeshtetet: boolean;
  mesazhProfili: string;
};

export function mesazhPerProfilin(
  mbeshtetet: boolean,
  leje: Notifications.PermissionStatus | null
): string {
  if (eshteExpoGo()) {
    return 'Push nuk mbështetet në Expo Go. Përdor build-in e aplikacionit (APK) për njoftime të largëta.';
  }
  if (!Device.isDevice) {
    return 'Njoftimet push funksionojnë vetëm në telefon fizik.';
  }
  if (!mbeshtetet) {
    return 'Njoftimet push nuk janë të disponueshme në këtë pajisje.';
  }
  if (leje === Notifications.PermissionStatus.GRANTED) {
    return 'Njoftimet push janë të aktivizuara për këtë pajisje.';
  }
  if (leje === Notifications.PermissionStatus.DENIED) {
    return 'Njoftimet nuk janë të lejuara. Aktivizoji te cilësimet e telefonit nëse dëshiron t’i marrësh.';
  }
  return 'Njoftimet push mund të aktivizohen që të marrësh përditësime për porositë.';
}

export const pushGjendjaDefault: PushGjendja = {
  mbeshtetet: pushILargetMbeshtetet(),
  mesazhProfili: mesazhPerProfilin(pushILargetMbeshtetet(), null),
};

export const PushGjendjaContext = createContext<PushGjendja>(pushGjendjaDefault);

export function usePushGjendja(): PushGjendja {
  return useContext(PushGjendjaContext);
}

async function krijoKanaletAndroid(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync('porosi-te-reja', {
    name: 'Porosi të reja',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    sound: 'default',
  });
  await Notifications.setNotificationChannelAsync('dergesa', {
    name: 'Dërgesa',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    sound: 'default',
  });
  await Notifications.setNotificationChannelAsync('statusi-porosise', {
    name: 'Statusi i porosisë',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 200, 120, 200],
    sound: 'default',
  });
  await Notifications.setNotificationChannelAsync('informim', {
    name: 'Informim',
    importance: AndroidImportance.DEFAULT,
    sound: 'default',
  });
}

function lexoProjectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  const ngaExtra = extra?.eas?.projectId?.trim();
  if (ngaExtra) return ngaExtra;
  const ngaEas = Constants.easConfig?.projectId?.trim();
  return ngaEas || null;
}

async function dialoguShpjeguesDheLeja(): Promise<boolean> {
  const ekzistues = await Notifications.getPermissionsAsync();
  if (ekzistues.status === Notifications.PermissionStatus.GRANTED) {
    return true;
  }
  // Në Android 13+ statusi është «denied» edhe para kërkesës së parë.
  if (!ekzistues.canAskAgain) {
    return false;
  }

  const dialogShfaqur = await AsyncStorage.getItem(STORAGE_DIALOG_SHFAQUR);
  if (dialogShfaqur === '1') {
    return false;
  }

  return new Promise(resolve => {
    Alert.alert(
      'Njoftimet',
      'Aktivizo njoftimet që të të njoftojmë për porosinë',
      [
        {
          text: 'Jo tani',
          style: 'cancel',
          onPress: () => {
            void AsyncStorage.setItem(STORAGE_DIALOG_SHFAQUR, '1');
            resolve(false);
          },
        },
        {
          text: 'Aktivizo',
          onPress: () => {
            void (async () => {
              await AsyncStorage.setItem(STORAGE_DIALOG_SHFAQUR, '1');
              const pas = await Notifications.requestPermissionsAsync();
              resolve(pas.status === Notifications.PermissionStatus.GRANTED);
            })();
          },
        },
      ]
    );
  });
}

/** Pa `devicePushToken`, kërkesa e token-it Expo rithërret dëgjuesin dhe hyn në cikël. */
async function ruajTokeninExpo(devicePushToken?: Notifications.DevicePushToken): Promise<boolean> {
  const projectId = lexoProjectId();
  if (!projectId) {
    console.warn('push: mungon EAS projectId');
    return false;
  }

  try {
    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId, devicePushToken });
    const token = tokenRes.data?.trim();
    if (!token) return false;
    return await ruajTokenPushNeSupabase(token);
  } catch (error) {
    // Edhe në APK, që shkaku të lexohet me `adb logcat`.
    const msg = error instanceof Error ? error.message : 'gabim token';
    console.warn('push token:', msg);
    return false;
  }
}

async function regjistroTokeninPush(): Promise<boolean> {
  await krijoKanaletAndroid();

  const lejet = await Notifications.getPermissionsAsync();
  let lejuar = lejet.status === Notifications.PermissionStatus.GRANTED;

  if (!lejuar) {
    const vazhdo = await dialoguShpjeguesDheLeja();
    if (!vazhdo) return false;
    const pas = await Notifications.getPermissionsAsync();
    lejuar = pas.status === Notifications.PermissionStatus.GRANTED;
    if (!lejuar) return false;
  }

  return ruajTokeninExpo();
}

export function usePushRegistration(
  onGjendjaNdryshoi: (gjendja: PushGjendja) => void
): void {
  const { session, loading } = useSesioni();
  const userId = session?.user?.id;
  const mbeshtetet = pushILargetMbeshtetet();

  const publikoGjendjen = useCallback(
    (status: Notifications.PermissionStatus | null) => {
      onGjendjaNdryshoi({
        mbeshtetet,
        mesazhProfili: mesazhPerProfilin(mbeshtetet, status),
      });
    },
    [mbeshtetet, onGjendjaNdryshoi]
  );

  const lexoDhePublikoLejen = useCallback(async () => {
    if (!mbeshtetet) {
      publikoGjendjen(null);
      return;
    }
    const perms = await Notifications.getPermissionsAsync();
    publikoGjendjen(perms.status);
  }, [mbeshtetet, publikoGjendjen]);

  useEffect(() => {
    if (loading) return;

    let aktiv = true;
    let tokeniURuajt = false;

    async function fillim() {
      if (!mbeshtetet) {
        publikoGjendjen(null);
        return;
      }

      await krijoKanaletAndroid();
      if (!aktiv) return;

      if (!userId) {
        await lexoDhePublikoLejen();
        if (!aktiv) return;
        return;
      }

      tokeniURuajt = await regjistroTokeninPush();
      if (!aktiv) return;
      await lexoDhePublikoLejen();
      if (!aktiv) return;
    }

    void fillim();

    // Android e lëshon ngjarjen edhe kur token-i nuk ka ndryshuar.
    let tokeniNativ: string | null = null;
    const tokenSub =
      userId && mbeshtetet
        ? Notifications.addPushTokenListener(event => {
            if (typeof event.data !== 'string' || event.data === tokeniNativ) return;
            tokeniNativ = event.data;
            void ruajTokeninExpo(event);
          })
        : null;

    // Leja mund të jepet te Cilësimet, ndërsa aplikacioni është në sfond.
    async function rikontrollo() {
      if (!mbeshtetet) return;
      const perms = await Notifications.getPermissionsAsync();
      if (!aktiv) return;
      publikoGjendjen(perms.status);
      if (!userId || tokeniURuajt) return;
      if (perms.status !== Notifications.PermissionStatus.GRANTED) return;
      tokeniURuajt = await ruajTokeninExpo();
    }

    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') void rikontrollo();
    });

    return () => {
      aktiv = false;
      appSub.remove();
      tokenSub?.remove();
    };
  }, [userId, loading, mbeshtetet, publikoGjendjen, lexoDhePublikoLejen]);
}