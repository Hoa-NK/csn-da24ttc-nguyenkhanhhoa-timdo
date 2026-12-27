/* ReFind Supabase configuration (publishable key only - protected by RLS). */
const SUPABASE_URL = 'https://ovgfialqbyjjybnuqpdt.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__9gRzemJg1GdyZlq6cczqw_wQpTabVY';

const sb = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
}) || null;
