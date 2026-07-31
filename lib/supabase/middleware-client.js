/**
 * lib/supabase/middleware-client.js
 *
 * Creates a Supabase client for use inside middleware.js.
 * Must use the request/response cookie pattern (no next/headers).
 */

import { createServerClient } from '@supabase/ssr';

/**
 * @param {import('next/server').NextRequest} request
 * @param {import('next/server').NextResponse} response
 */
export function createSupabaseMiddlewareClient(request, response) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );
}
