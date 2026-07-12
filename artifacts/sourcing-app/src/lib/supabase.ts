import { createClient } from '@supabase/supabase-js';

// Replit secrets are named SUPABASE_URL / SUPABASE_ANON_KEY (no VITE_ prefix).
// vite.config.ts adds 'SUPABASE_' to envPrefix so Vite exposes them here.
const supabaseUrl = (import.meta.env.SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL) as string;
const supabaseAnonKey = (import.meta.env.SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
