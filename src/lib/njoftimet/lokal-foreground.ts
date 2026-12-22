import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { pushILargetMbeshtetet } from '@/lib/njoftimet/mjedisi';
import { nxjerrTeDhenatNjoftimit, type NjoftimRow } from '@/lib/njoftimet/tipi';

function triggerPerKanal(channel: string): Notifications.NotificationTriggerInput {
  if (Platform.OS === 'android') {
    return { channelId: channel };
  }
  return null;
}

/** Njoftim lokal vetëm kur push i largët nuk është aktiv (p.sh. Expo Go). */
export async function planifikoNjoftimLokalNeseDuhet(row: NjoftimRow): Promise<void> {
  if (pushILargetMbeshtetet()) return;

  const perms = await Notifications.getPermissionsAsync();
  if (perms.status !== Notifications.PermissionStatus.GRANTED) return;

  const { orderId, status } = nxjerrTeDhenatNjoftimit(row.data);
  const kanali = row.channel?.trim() || 'informim';

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: row.title,
        body: row.body,
        data: {
          type: row.type,
          orderId: orderId ?? row.order_id ?? undefined,
          status,
        },
        sound: 'default',
      },
      trigger: triggerPerKanal(kanali),
    });
  } catch {
    // fallback i qetë
  }
}

export async function dergoNjoftimProveLokal(): Promise<void> {
  const perms = await Notifications.getPermissionsAsync();
  if (perms.status !== Notifications.PermissionStatus.GRANTED) {
    const kërko = await Notifications.requestPermissionsAsync();
    if (kërko.status !== Notifications.PermissionStatus.GRANTED) {
      throw new Error('Leja për njoftime nuk është dhënë.');
    }
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Njoftim prove',
      body: 'Ky është një njoftim lokal provë nga Porosia.',
      sound: 'default',
    },
    trigger: triggerPerKanal('informim'),
  });
}