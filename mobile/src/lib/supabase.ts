// The same Supabase project as the web app. The public URL and anon key come from app/config.js
// (copied by `npm run sync-shared`); the database's security rules decide what each person can see.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import config from '../shared/generated/config.json';

export const supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
  auth: {
    // sessions are kept on the phone so people stay signed in
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Keep the sign-in fresh only while the app is open (recommended for React Native)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', state => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}

// Same rule as the web app: throw on error, return the data otherwise
export function chk<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}
