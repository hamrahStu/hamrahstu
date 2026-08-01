/**
 * lib/auth/actions.js
 *
 * Server Actions for authentication.
 * These run on the server and are called from Client Components.
 */

'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '../supabase/server';

/**
 * Handles email/password login.
 * Called from the LoginForm Client Component via a form action.
 *
 * When "remember" is falsy (unchecked), all Supabase auth cookies are
 * converted to session cookies (no expires / maxAge) so they are
 * cleared automatically when the browser is closed.
 *
 * @param {Object} prevState - Previous state (for useActionState)
 * @param {FormData} formData
 * @returns {{ error: string | null }}
 */
export async function loginAction(prevState, formData) {
  const email = formData.get('email')?.toString().trim();
  const password = formData.get('password')?.toString();
  // Checkbox sends 'on' when checked; absent (null) when unchecked
  const remember = formData.get('remember') === 'on';

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  // If "remember me" was NOT checked, convert all Supabase auth cookies to
  // session cookies by removing their expiry. This means they will be
  // cleared when the browser is closed, forcing a fresh login next time.
  if (!remember) {
    const cookieStore = await cookies();
    const allCookies = cookieStore.getAll();
    const authCookieNames = allCookies
      .map((c) => c.name)
      .filter((name) => name.startsWith('sb-') || name.startsWith('supabase-'));

    for (const name of authCookieNames) {
      const value = cookieStore.get(name)?.value;
      if (value) {
        // Re-set without maxAge / expires → becomes a browser session cookie
        cookieStore.set(name, value, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          // No maxAge / expires — will be deleted when the browser closes
        });
      }
    }
  }

  // Redirect on success — this throws internally so no return needed
  redirect('/dashboard');
}

/**
 * Handles logout.
 * Can be called from any Server Action or directly from a form.
 */
export async function logoutAction() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}
