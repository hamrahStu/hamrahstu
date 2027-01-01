/**
 * app/dashboard/layout.jsx
 *
 * Dashboard layout — includes the top navigation bar with logout.
 */

import Image from 'next/image';
import { logoutAction } from '../../lib/auth/actions';
import { createSupabaseServerClient } from '../../lib/supabase/server';

export const metadata = {
  title: 'Dashboard — HD Education',
  description: 'Search and filter university scholarship programs in HD Education.',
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
            <h1>
              <Image src="/brand/logo-horizontal-color.png" alt="HD Education — همراه دانشجو" width={1200} height={212} loading="eager" className="h-auto w-44 sm:w-56" />
            </h1>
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
            <span className="font-extrabold text-rose-600">HD</span> <span className="font-extrabold text-[#072c50]">EDUCATION</span> &mdash; University Scholarship System
          </div>
          <div lang="fa" dir="rtl" className="font-semibold text-[#072c50]">همراه دانشجو</div>
        </div>
      </footer>
    </div>
  );
}
