import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';

type PlatformaPush = 'android' | 'ios';

let tokeniAktualLokal: string | null = null;

function emriPajisjes(): string | null {
  return Device.modelName?.trim() || Device.deviceName?.trim() || null;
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
  const token = tokeniAktualLokal;
  if (!token) return;
  try {
    await supabase.from('push_tokens').delete().eq('token', token);
  } catch {
    // dalja nga llogaria nuk bllokohet
  } finally {
    tokeniAktualLokal = null;
  }
}