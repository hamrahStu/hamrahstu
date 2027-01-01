/** Shown immediately while the dashboard's data is fetched on the server. */
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Loading programs" className="animate-pulse space-y-6">
      <div className="rounded-3xl border border-white/80 bg-white/75 p-6 sm:p-7">
        <div className="h-10 rounded-2xl bg-slate-100" />
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="h-14 rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-52 rounded-3xl border border-white/80 bg-white/75" />
      ))}
    </div>
  );
}
