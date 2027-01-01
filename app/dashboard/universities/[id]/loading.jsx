/**
 * app/dashboard/universities/[id]/loading.jsx
 *
 * Loading skeleton shown by Next.js while the Server Component renders.
 * Matches the crimson-rose design of the actual page.
 */

export default function UniversityDetailLoading() {
  return (
    <div className="min-h-screen bg-ambient-mesh animate-pulse">
      {/* Hero skeleton */}
      <div className="bg-[linear-gradient(110deg,#072c50_0%,#0b2f58_30%,#5c1a40_68%,#d62839_100%)]">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-8 py-8">
          {/* Back button skeleton */}
          <div className="h-8 w-32 rounded-xl bg-white/20" />

          <div className="mt-5 flex items-center gap-5">
            <div className="h-16 w-16 rounded-2xl bg-white/20 flex-shrink-0" />
            <div className="space-y-3">
              <div className="h-8 w-72 rounded-xl bg-white/25" />
              <div className="flex gap-2">
                <div className="h-6 w-32 rounded-full bg-white/20" />
                <div className="h-6 w-28 rounded-full bg-white/20" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab bar skeleton */}
      <div className="border-b border-slate-200/60 bg-white/80 px-4 sm:px-8 pt-2 flex gap-2">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-9 w-28 rounded-t-xl bg-slate-100 mb-[-1px]" />
        ))}
      </div>

      {/* Content skeleton */}
      <div className="mx-auto max-w-screen-xl px-4 sm:px-8 py-8 space-y-10">
        {/* Policy cards */}
        <div>
          <div className="h-3 w-40 rounded-full bg-slate-200 mb-4" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="rounded-2xl border border-slate-100 bg-slate-100/70 p-5 space-y-2">
                <div className="h-2.5 w-24 rounded-full bg-slate-200" />
                <div className="h-3 w-full rounded-full bg-slate-200" />
                <div className="h-3 w-3/4 rounded-full bg-slate-200" />
                <div className="h-3 w-5/6 rounded-full bg-slate-200" />
              </div>
            ))}
          </div>
        </div>

        {/* Table skeleton */}
        {[1, 2].map((n) => (
          <div key={n}>
            <div className="h-3 w-36 rounded-full bg-slate-200 mb-4" />
            <div className="rounded-2xl border border-slate-100 overflow-hidden">
              <div className="h-10 bg-slate-100" />
              {[1, 2, 3, 4, 5].map((r) => (
                <div key={r} className="flex gap-4 px-4 py-3 border-t border-slate-100">
                  <div className="h-3 w-1/4 rounded-full bg-slate-200" />
                  <div className="h-3 w-1/3 rounded-full bg-slate-100" />
                  <div className="h-3 w-1/4 rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
