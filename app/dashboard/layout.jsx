/**
 * app/dashboard/layout.jsx
 *
 * Dashboard layout — includes the top navigation bar with logout.
 */

import { logoutAction } from '../../lib/auth/actions';
import { createSupabaseServerClient } from '../../lib/supabase/server';

export const metadata = {
  title: 'Dashboard — HD Knowledge Base',
  description: 'Search and filter university scholarship programs in HD Knowledge Base (Owner: Hamrah Daneshju).',
};

export default async function DashboardLayout({ children }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-ambient-mesh text-slate-900 flex flex-col justify-between">
      <div>
        {/* Top navigation bar */}
        <header className="border-b border-slate-200/60 bg-white/75 backdrop-blur-2xl sticky top-0 z-30 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]">
          <div className="mx-auto flex max-w-screen-2xl items-center justify-between px-4 py-3.5 sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-rose-700 text-white shadow-sm shadow-rose-600/30">
                <svg aria-hidden="true" className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM3.89 9L12 4.57 20.11 9 12 13.43 3.89 9zM5 13.26v4.66l7 3.82 7-3.82v-4.66l-7 3.82-7-3.82z" />
                </svg>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  HD Knowledge Base
                </h1>
                <span className="text-[10px] font-extrabold text-amber-900 bg-gradient-to-r from-amber-100 to-amber-200/80 border border-amber-300/40 px-2 py-0.5 rounded-lg uppercase tracking-wider shadow-2xs w-fit">
                  Hamrah Daneshju (HD)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {user && (
                <span className="hidden text-xs font-semibold text-slate-500 sm:block">
                  {user.email}
                </span>
              )}
              <form action={logoutAction}>
                <button
                  id="logout-button"
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/70 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-rose-50/90 hover:text-rose-700 hover:border-rose-200/80 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all active:scale-95"
                >
                  <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

      {/* System Footer */}
      <footer className="mt-12 border-t border-slate-200/60 bg-white/50 backdrop-blur-md py-4 text-xs text-slate-500">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="font-medium">
            <span className="font-extrabold text-slate-800">HD Knowledge Base</span> &mdash; University Scholarship System
          </div>
          <div className="flex items-center gap-1.5 font-medium text-slate-600">
            <span className="font-semibold text-slate-900 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md">Hamrah Daneshju (HD)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
