// Central place to read the two Supabase values Menuto needs.
// Both come from your Supabase project settings and go in `.env.local`
// (see SETUP.md). Nothing else — no connection strings, no service keys.

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// New Supabase projects issue a "publishable" key (sb_publishable_...).
// Older ones use a JWT "anon" key. Either works — we accept both names.
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

/** True once both values are present in the environment. */
export const isSupabaseConfigured =
  SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;
