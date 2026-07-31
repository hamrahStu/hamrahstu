/**
 * lib/supabase/client.js
 *
 * Browser-side Supabase client.
 * Import this in Client Components that need to talk to Supabase directly.
 */

'use client';

import { createBrowserClient } from '@supabase/ssr';

let _client;

/**
 * Returns a singleton Supabase browser client.
 * Memoized to avoid creating multiple GoTrueClient instances.
 */
export function createSupabaseBrowserClient() {
  if (_client) return _client;
  _client = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  return _client;
}
