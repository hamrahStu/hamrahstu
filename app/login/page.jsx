/**
 * app/login/page.jsx
 *
 * Login page — Server Component shell wrapping the LoginForm Client Component.
 */

import { LoginForm } from '../../components/auth/LoginForm.jsx';

export const metadata = {
  title: 'Sign In — Hamrah',
};

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-ambient-mesh">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-white/80 bg-white/75 backdrop-blur-2xl p-8 sm:p-10 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.08)] space-y-6 ring-1 ring-slate-900/5">
          <div className="text-center space-y-2.5">
            <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-rose-700 text-white shadow-md shadow-rose-600/30">
              <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM3.89 9L12 4.57 20.11 9 12 13.43 3.89 9zM5 13.26v4.66l7 3.82 7-3.82v-4.66l-7 3.82-7-3.82z" />
              </svg>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              University Scholarship Search
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Sign in to browse available scholarships and programs.
            </p>
          </div>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
