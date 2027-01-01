/**
 * app/dashboard/layout.jsx
 *
 * Dashboard layout — includes the top navigation bar with logout.
 */

import Image from 'next/image';
import { logoutAction } from '../../lib/auth/actions';
import { getUserProfile } from '../../lib/users';
import { getCurrentUser } from '../../lib/supabase/server';

export const metadata = {
  title: 'Dashboard — HD Education',
  description: 'Search and filter university scholarship programs in HD Education.',
};

export default async function DashboardLayout({ children }) {
  const user = await getCurrentUser();
  const name = getUserProfile(user?.email)?.name ?? user?.email ?? '';
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  return (
    <div className="min-h-screen bg-ambient-mesh text-slate-900 flex flex-col justify-between">
      <div>
        {/* Top navigation bar */}
        <header className="border-b border-slate-200/60 bg-white/75 backdrop-blur-2xl sticky top-0 z-30 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.03)]">
          <div className="mx-auto flex max-w-screen-2xl h-[67px] items-center justify-between gap-3 px-4 sm:px-8">
            <h1>
              <Image src="/brand/logo-horizontal-color.png" alt="HD Education — همراه دانشجو" width={1200} height={212} loading="eager" className="h-auto w-44 sm:w-56" />
            </h1>
            {user && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-white py-1 pl-1 pr-1 shadow-sm md:pr-4">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,#072c50_20%,#d62839_100%)] text-xs font-extrabold text-white ring-2 ring-white"
                  >
                    {initials}
                  </span>
                  <span className="hidden flex-col leading-tight md:flex">
                    <span className="text-xs font-extrabold text-[#072c50]">{name}</span>
                    {name !== user.email && <span className="text-[11px] font-medium text-slate-500">{user.email}</span>}
                  </span>
                </div>

                <form action={logoutAction}>
                  <button
                    id="logout-button"
                    type="submit"
                    className="group inline-flex h-11 items-center gap-2 rounded-full border border-slate-200/80 bg-white px-4 text-xs font-bold text-[#072c50] shadow-sm transition-all hover:border-[#072c50] hover:bg-[#072c50] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#072c50]/30 active:scale-95"
                  >
                    <svg aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span className="hidden sm:inline">Sign out</span>
                    <span className="sr-only sm:hidden">Sign out</span>
                  </button>
                </form>
              </div>
            )}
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
