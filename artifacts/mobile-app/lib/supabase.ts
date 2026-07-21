import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://ejmjrlmgbjbtcgsmdywp.supabase.co';
const SUPABASE_ANON_KEY = process.env['EXPO_PUBLIC_SUPABASE_ANON_KEY'] ?? '';

if (!SUPABASE_ANON_KEY) {
  console.warn('[supabase] EXPO_PUBLIC_SUPABASE_ANON_KEY is not set');
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // React Native: no URL-based session detection
  },
});
