/**
 * components/auth/LoginForm.jsx
 *
 * Client Component: Login form.
 * Uses the loginAction Server Action via useActionState.
 *
 * "Remember me" behaviour:
 *   - Checked  → email & password are saved to localStorage; fields are
 *                pre-populated on every subsequent visit to the login page.
 *   - Unchecked → any previously saved credentials are cleared from
 *                 localStorage and the session cookie expires on browser close.
 */

'use client';

import { useActionState, useState, useEffect, useRef } from 'react';
import { loginAction } from '../../lib/auth/actions';
import { Spinner } from '../ui/Spinner.jsx';

const STORAGE_KEY = 'hd_remembered_credentials';
const initialState = { error: null };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Load saved credentials once on mount (client-only)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const { email: savedEmail, password: savedPassword } = JSON.parse(saved);
        if (savedEmail)   setEmail(savedEmail);
        if (savedPassword) setPassword(savedPassword);
        setRemember(true);
      }
    } catch {
      // Ignore malformed data
    }
  }, []);

  // Save or clear credentials whenever the form is submitted successfully.
  // We intercept the native form submit to persist before the Server Action fires.
  const formRef = useRef(null);

  function handleSubmit(e) {
    if (remember) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ email, password }));
      } catch { /* storage full or private-browsing — ignore */ }
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
    // Let the form's action= proceed normally (Server Action)
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      className="space-y-4"
      noValidate
    >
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
        <label htmlFor="email" className="block text-[11px] font-extrabold text-[#072c50] mb-1.5 uppercase tracking-wider">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isPending}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-2xl border border-slate-200/90 bg-white/60 backdrop-blur-md px-4 py-3 text-sm text-slate-900 shadow-2xs placeholder-slate-400 focus:bg-white focus:border-[#d62839] focus:outline-none focus:ring-4 focus:ring-[#d62839]/15 disabled:opacity-60 transition-all font-medium"
          placeholder="e.g. jsmith@university.edu"
        />
      </div>

      <div>
        <label htmlFor="password" className="block text-[11px] font-extrabold text-[#072c50] mb-1.5 uppercase tracking-wider">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={isPending}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-slate-200/90 bg-white/60 backdrop-blur-md pl-4 pr-16 py-3 text-sm text-slate-900 shadow-2xs placeholder-slate-400 focus:bg-white focus:border-[#d62839] focus:outline-none focus:ring-4 focus:ring-[#d62839]/15 disabled:opacity-60 transition-all font-medium"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-controls="password"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute inset-y-0 right-2 my-auto h-8 rounded-xl px-2.5 text-xs font-bold text-slate-500 hover:text-[#d62839] cursor-pointer transition-colors"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      {/* Remember me checkbox */}
      <div className="flex items-center justify-between">
        <label htmlFor="remember" className="flex items-center gap-2.5 cursor-pointer group select-none">
          <div className="relative flex items-center">
            <input
              id="remember"
              name="remember"
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              disabled={isPending}
              className="peer h-4 w-4 rounded-md border border-slate-300 bg-white/60 backdrop-blur-md checked:bg-[#d62839] checked:border-[#d62839] focus:outline-none focus:ring-2 focus:ring-[#d62839]/20 disabled:opacity-60 cursor-pointer transition-all appearance-none"
            />
            {/* Custom checkmark */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute left-0.5 top-0.5 h-3 w-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <span className="text-xs font-semibold text-slate-600 group-hover:text-slate-900 transition-colors">
            Remember me
          </span>
        </label>
        <span className="text-[10px] text-slate-400 font-medium">
          {remember ? 'Credentials saved' : 'Stay signed in across sessions'}
        </span>
      </div>

      <button
        id="login-submit"
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#d62839] to-[#b81d2f] px-4 py-3.5 text-sm font-extrabold text-white shadow-sm shadow-[#d62839]/30 hover:from-[#b81d2f] hover:to-[#9c1626] hover:shadow-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#d62839] focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all active:scale-[0.99]"
      >
        {isPending && <Spinner size="sm" className="text-white" />}
        {isPending ? 'Signing in…' : 'Sign In'}
      </button>
    </form>
  );
}

