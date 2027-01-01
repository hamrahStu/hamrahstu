/**
 * app/dashboard/page.jsx
 *
 * Dashboard page — Server Component.
 *
 * Reads filter params from URL search params, fetches filtered data from
 * PostgreSQL (server-side), and passes to Client Components for rendering.
 *
 * All filtering, sorting, and pagination happens in PostgreSQL — the browser
 * never receives the full dataset.
 */

import { Suspense } from 'react';
import { FilterBar } from '../../components/dashboard/FilterBar.jsx';
import { ProgramsTable } from '../../components/dashboard/ProgramsTable.jsx';
import { Pagination } from '../../components/dashboard/Pagination.jsx';
import { Spinner } from '../../components/ui/Spinner.jsx';
import { getPrograms, getFilterOptions } from '../../lib/db/programs';
import { createSupabaseServerClient } from '../../lib/supabase/server';

const PAGE_SIZE = 50;

/**
 * @param {Object} props
 * @param {Object} props.searchParams - URL search params (from Next.js App Router)
 */
export default async function DashboardPage({ searchParams }) {
  const params = await searchParams;

  const page = Math.max(1, parseInt(params.page ?? '1', 10));
  const sortBy = params.sortBy ?? 'institution';
  const sortDir = params.sortDir ?? 'asc';

  // Fetch the logged-in user's email for the PDF export header
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  const userEmail = user?.email ?? '';

  // Run filter options and programs fetch in parallel
  const [filterOptions, programsResult] = await Promise.all([
    getFilterOptions(params),
    getPrograms({
      search: params.search ?? '',
      university: params.university ?? '',
      faculty: params.faculty ?? '',
      program: params.program ?? '',
      degree: params.degree ?? '',
      language: params.language ?? '',
      city: params.city ?? '',
      country: params.country ?? '',
      studyPeriod: params.studyPeriod ?? '',
      currency: params.currency ?? '',
      page,
      pageSize: PAGE_SIZE,
      sortBy,
      sortDir,
    }),
  ]);

  const { data: programs, count, error } = programsResult;

  return (
    <div className="space-y-6">
      {/* Filters card */}
      <div className="rounded-3xl border border-white/80 bg-white/75 backdrop-blur-2xl p-6 sm:p-7 shadow-[0_10px_35px_-5px_rgba(15,23,42,0.04)] ring-1 ring-slate-900/5">
        <Suspense
          fallback={
            <div className="flex items-center gap-2 text-sm text-slate-500 py-4">
              <Spinner size="sm" className="text-rose-600" />
              Loading filter options…
            </div>
          }
        >
          <FilterBar options={filterOptions} />
        </Suspense>
      </div>

      {/* Error state */}
      {error && (
        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/80 backdrop-blur-md p-5 text-sm text-rose-800 shadow-xs">
          <div className="font-bold mb-1">Error loading programs</div>
          <div>{error}</div>
        </div>
      )}

      {/* Programs table */}
      {!error && (
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-20">
              <Spinner size="lg" className="text-rose-600" />
            </div>
          }
        >
          <ProgramsTable programs={programs} count={count} userEmail={userEmail} />
        </Suspense>
      )}

      {/* Pagination */}
      {!error && count > PAGE_SIZE && (
        <Suspense fallback={null}>
          <Pagination
            currentPage={page}
            totalCount={count}
            pageSize={PAGE_SIZE}
          />
        </Suspense>
      )}
    </div>
  );
}
