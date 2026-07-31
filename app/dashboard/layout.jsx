/**
 * app/dashboard/layout.jsx
 *
 * Dashboard layout — includes the top navigation bar with logout.
 */

import { logoutAction } from '../../lib/auth/actions';
import { createSupabaseServerClient } from '../../lib/supabase/server';

export const metadata = {
  title: 'Dashboard — Hamrah Scholarship Search',
  description: 'Search and filter university scholarship programs.',
};

export default async function DashboardLayout({ children }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-100 via-gray-100 to-rose-50/30 text-gray-900">
      {/* Top navigation bar */}
      <header className="border-b border-white/60 bg-white/70 backdrop-blur-xl sticky top-0 z-30 shadow-xs">
        <div className="mx-auto flex max-w-screen-2xl items-center justify-between px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-red-600 text-white shadow-xs">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM3.89 9L12 4.57 20.11 9 12 13.43 3.89 9zM5 13.26v4.66l7 3.82 7-3.82v-4.66l-7 3.82-7-3.82z" />
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-gray-900 tracking-tight">
                ScholarSearch
              </h1>
              <span className="text-[10px] font-bold text-amber-900 bg-amber-100/80 px-2 py-0.5 rounded-md uppercase tracking-wider">
                HAMRAH
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {user && (
              <span className="hidden text-xs font-medium text-gray-500 sm:block">
                {user.email}
              </span>
            )}
            <form action={logoutAction}>
              <button
                id="logout-button"
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200/80 bg-white/60 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-red-50/80 hover:text-red-700 hover:border-red-200 focus:outline-none transition-all"
              >
                <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Page content */}
      <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
