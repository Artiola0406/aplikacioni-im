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

/** Ia kalon token-in e pajisjes llogarisë aktuale, edhe nëse i takonte llogarisë së mëparshme. */
export async function ruajTokenPushNeSupabase(token: string): Promise<boolean> {
  const platform: PlatformaPush = Platform.OS === 'ios' ? 'ios' : 'android';

  const { error } = await supabase.rpc('register_push_token', {
    p_token: token,
    p_platform: platform,
    p_device_name: emriPajisjes(),
  });

  if (error) {
    console.warn('register_push_token:', error.message);
    return false;
  }
  tokeniAktualLokal = token;
  return true;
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