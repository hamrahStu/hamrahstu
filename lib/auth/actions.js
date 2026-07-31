/**
 * lib/auth/actions.js
 *
 * Server Actions for authentication.
 * These run on the server and are called from Client Components.
 */

'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '../supabase/server';

/**
 * Handles email/password login.
 * Called from the LoginForm Client Component via a form action.
 *
 * @param {Object} prevState - Previous state (for useActionState)
 * @param {FormData} formData
 * @returns {{ error: string | null }}
 */
export async function loginAction(prevState, formData) {
  const email = formData.get('email')?.toString().trim();
  const password = formData.get('password')?.toString();

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const supabase = await createSupabaseServerClient();

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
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
