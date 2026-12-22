import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { pushILargetMbeshtetet } from '@/lib/njoftimet/mjedisi';
import { supabase } from '@/lib/supabase';

type PlatformaPush = 'android' | 'ios';

let tokeniAktualLokal: string | null = null;

function emriPajisjes(): string | null {
  return Device.modelName?.trim() || Device.deviceName?.trim() || null;
}

function lexoEasProjectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  const ngaExtra = extra?.eas?.projectId?.trim();
  if (ngaExtra) return ngaExtra;
  return Constants.easConfig?.projectId?.trim() || null;
}

/** Lexo token-in e pajisjes edhe pas rinisjes së aplikacionit (para ruajtjes në memorie). */
async function tokeniPushNgaPajisja(): Promise<string | null> {
  if (!pushILargetMbeshtetet()) return null;
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (perms.status !== Notifications.PermissionStatus.GRANTED) return null;
    const projectId = lexoEasProjectId();
    if (!projectId) return null;
    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    return tokenRes.data?.trim() || null;
  } catch {
    return null;
  }
}

export async function ruajTokenPushNeSupabase(
  userId: string,
  token: string
): Promise<void> {
  const platform: PlatformaPush = Platform.OS === 'ios' ? 'ios' : 'android';
  const now = new Date().toISOString();

  const { error } = await supabase.from('push_tokens').upsert(
    {
      user_id: userId,
      token,
      platform,
      device_name: emriPajisjes(),
      last_seen_at: now,
      enabled: true,
    },
    { onConflict: 'token' }
  );

  if (error && __DEV__) {
    console.warn('push_tokens upsert:', error.message);
  } else if (!error) {
    tokeniAktualLokal = token;
  }
}

/** Fshi token-in e kësaj pajisjeje para signOut; nuk hedh gabim. */
export async function fshiTokeninPushPajisjes(): Promise<void> {
  const token = tokeniAktualLokal ?? (await tokeniPushNgaPajisja());
  if (!token) return;
  try {
    await supabase.from('push_tokens').delete().eq('token', token);
  } catch {
    // dalja nga llogaria nuk bllokohet
  } finally {
    tokeniAktualLokal = null;
  }
}