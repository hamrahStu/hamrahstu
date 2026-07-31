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
    <div className="w-full max-w-md">
      <div className="rounded-3xl border border-gray-200/80 bg-white p-8 sm:p-10 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-600 text-white shadow-sm">
            <svg className="h-6 w-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM3.89 9L12 4.57 20.11 9 12 13.43 3.89 9zM5 13.26v4.66l7 3.82 7-3.82v-4.66l-7 3.82-7-3.82z" />
            </svg>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight">
            University Scholarship Search
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 font-medium">
            Sign in to browse available scholarships and programs.
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
