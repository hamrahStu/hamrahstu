/**
 * lib/supabase/server.js
 *
 * Server-side Supabase client (Server Components, Route Handlers, Server Actions).
 * Reads and writes session cookies using next/headers.
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';

/**
 * Creates a Supabase client for use in Server Components.
 * Must be called inside a request context (where next/headers is available).
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // setAll is called from a Server Component — cookies are read-only.
            // The middleware handles cookie refresh so this is safe to ignore.
          }
        },
      },
    }
  );
}

/**
 * Creates a Supabase admin client using the service role key.
 * Bypasses RLS. Only use in trusted server-side code.
 */
export async function createSupabaseAdminClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll() {},
      },
    }
  );
}

/**
 * Creates a minimal, cookie-free Supabase client using the anon key.
 *
 * Use this ONLY for public, non-user-specific read queries (e.g. filter options).
 * It does NOT read or write cookies, so it is safe to call inside `unstable_cache`.
 * It does NOT send auth headers, so it is subject to normal RLS (anon role).
 */
export function createSupabaseAnonClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return []; },
        setAll() {},
      },
    }
  );
}

/**
 * The signed-in user's token claims (includes `email`), or null. getClaims()
 * verifies the token's signature locally, so it usually needs no network call.
 * React's cache() shares the result between the layout and the page.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims ?? null;
});
