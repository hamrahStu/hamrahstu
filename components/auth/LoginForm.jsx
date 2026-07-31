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
          className="rounded-2xl border border-rose-200/80 bg-rose-50/90 backdrop-blur-md p-4 text-xs font-semibold text-rose-800 shadow-2xs"
        >
          {state.error}
        </div>
      )}

      <div>
        <label htmlFor="email" className="block text-[11px] font-extrabold text-slate-600 mb-1.5 uppercase tracking-wider">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isPending}
          className="w-full rounded-2xl border border-slate-200/90 bg-white/60 backdrop-blur-md px-4 py-2.5 text-sm text-slate-900 shadow-2xs placeholder-slate-400 focus:bg-white focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/20 disabled:opacity-60 transition-all font-medium"
          placeholder="e.g. jsmith@university.edu"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-[11px] font-extrabold text-slate-600 mb-1.5 uppercase tracking-wider">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={isPending}
          className="w-full rounded-2xl border border-slate-200/90 bg-white/60 backdrop-blur-md px-4 py-2.5 text-sm text-slate-900 shadow-2xs placeholder-slate-400 focus:bg-white focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/20 disabled:opacity-60 transition-all font-medium"
          placeholder="••••••••"
        />
      </div>

      <button
        id="login-submit"
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm shadow-rose-600/25 hover:from-rose-700 hover:to-rose-800 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-[0.99]"
      >
        {isPending && <Spinner size="sm" className="text-white" />}
        {isPending ? 'Signing in…' : 'Sign In'}
      </button>
    </form>
  );
}
