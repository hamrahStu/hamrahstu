/**
 * proxy.js
 *
 * Auth guard for the entire application.
 * (Previously named middleware.js — renamed to proxy.js per Next.js 16 conventions)
 *
 * - Refreshes the Supabase session cookie on every request.
 * - Redirects unauthenticated users to /login.
 * - Allows /login and /api/heartbeat through without auth.
 */

import { NextResponse } from 'next/server';
import { createSupabaseMiddlewareClient } from './lib/supabase/middleware-client';

// Routes that are accessible without authentication
const PUBLIC_ROUTES = ['/login'];

// API routes that bypass auth entirely
const PUBLIC_API_ROUTES = ['/api/heartbeat', '/api/favicon'];


export async function proxy(request) {
  const { pathname } = request.nextUrl;

  // Allow public API routes through unconditionally
  if (PUBLIC_API_ROUTES.some((r) => pathname.startsWith(r))) {
    return NextResponse.next();
  }

  // Create a mutable response to pass to the Supabase client
  const response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createSupabaseMiddlewareClient(request, response);

  // Refreshes an expired session, then verifies the token's signature.
  // Never trust getSession() alone: it does not verify the cookie.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  const isPublicRoute = PUBLIC_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + '/')
  );

  // Unauthenticated user trying to access a protected route
  if (!user && !isPublicRoute) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated user trying to visit /login — redirect to dashboard
  if (user && pathname === '/login') {
    const dashboardUrl = new URL('/dashboard', request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static  (static files)
     * - _next/image   (image optimization)
     * - favicon.ico
     * - public folder images/svg/etc.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
