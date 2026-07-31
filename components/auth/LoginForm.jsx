/**
 * components/auth/LoginForm.js
 *
 * Client Component: Login form.
 * Uses the loginAction Server Action via useActionState.
 */

'use client';

import { useActionState } from 'react';
import { loginAction } from '../../lib/auth/actions';
import { Spinner } from '../ui/Spinner.jsx';

const initialState = { error: null };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state?.error && (
        <div
          role="alert"
          id="login-error"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 shadow-xs"
        >
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isPending}
          className="w-full rounded-xl border border-gray-300 bg-gray-50/50 px-3.5 py-2.5 text-sm text-gray-900 shadow-xs placeholder-gray-400 focus:bg-white focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:opacity-60 transition-all font-medium"
          placeholder="e.g. jsmith@university.edu"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={isPending}
          className="w-full rounded-xl border border-gray-300 bg-gray-50/50 px-3.5 py-2.5 text-sm text-gray-900 shadow-xs placeholder-gray-400 focus:bg-white focus:border-red-600 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:opacity-60 transition-all font-medium"
          placeholder="••••••••"
        />
      </div>

      <button
        id="login-submit"
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-xs hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-[0.99]"
      >
        {isPending && <Spinner size="sm" className="text-white" />}
        {isPending ? 'Signing in…' : 'Sign In'}
      </button>
    </form>
  );
}
