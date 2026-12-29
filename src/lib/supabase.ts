import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

import { fetchMeRiprovim } from '@/lib/fetch-me-timeout';

const webAuthStorage = {
  getItem: async (key: string) =>
    typeof window === 'undefined' ? null : window.localStorage.getItem(key),
  setItem: async (key: string, value: string) => {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
  },
  removeItem: async (key: string) => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
  },
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_KEY?.trim() ?? '';

/** Kur është false, `_layout.tsx` tregon mesazh; pa këtë, `createClient` e rrëzon aplikacionin në nisje. */
export const supabaseKonfiguruar = /^https?:\/\//.test(supabaseUrl) && supabaseKey.length > 0;

export const supabase = createClient(
  supabaseKonfiguruar ? supabaseUrl : 'https://pa-konfigurim.invalid',
  supabaseKonfiguruar ? supabaseKey : 'pa-konfigurim',
  {
    auth: {
      storage: Platform.OS === 'web' ? webAuthStorage : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    // Pa internet, 3 riprovimet e librarisë e vonojnë mesazhin rreth 7 sekonda; ekranet kanë «Provo përsëri».
    db: { retry: false },
    global: {
      fetch: fetchMeRiprovim,
    },
  }
);

if (Platform.OS !== 'web') {
  const rifreskoSipasGjendjes = (gjendja: string | null | undefined) => {
    if (gjendja === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  };

  rifreskoSipasGjendjes(AppState.currentState);
  AppState.addEventListener('change', rifreskoSipasGjendjes);
}