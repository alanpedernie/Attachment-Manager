import { createClient } from '@supabase/supabase-js';

// Replit secrets are named SUPABASE_URL / SUPABASE_ANON_KEY (no VITE_ prefix).
// vite.config.ts adds 'SUPABASE_' to envPrefix so Vite exposes them here.
const rawUrl = (import.meta.env.SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL ?? '') as string;
const supabaseAnonKey = (import.meta.env.SUPABASE_ANON_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY ?? '') as string;

if (!rawUrl || !supabaseAnonKey) {
  throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY must be set.');
}

// createClient needs just the origin — strip any accidental path (e.g. /rest/v1/)
// that gets copied from the Supabase dashboard API URL field.
let supabaseUrl: string;
try {
  supabaseUrl = new URL(rawUrl).origin;
} catch {
  throw new Error(`SUPABASE_URL is not a valid URL: "${rawUrl}"`);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // Required for the email-confirmation redirect flow: Supabase embeds
    // the token in the URL hash (#access_token=…) and the client picks it up.
    detectSessionInUrl: true,
  },
});
