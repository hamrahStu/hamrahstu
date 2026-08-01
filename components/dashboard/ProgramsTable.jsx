/**
 * components/dashboard/ProgramsTable.js
 *
 * Client Component: Sortable table of programs.
 *
 * Sorting is handled via URL search params → triggers server re-fetch.
 * Row click opens the UniversityModal.
 */

'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback, useState, useTransition } from 'react';
import { UniversityModal, prefetchUniversity } from './UniversityModal.jsx';
import { ProgramCard } from './ProgramCard.jsx';

const COLUMNS = [
  { key: 'institution', label: 'University', sortable: true },
  { key: 'title', label: 'Program', sortable: true },
  { key: 'academic_unit', label: 'Faculty', sortable: true },
  { key: 'qualification', label: 'Degree', sortable: true },
  { key: 'instruction_language', label: 'Language', sortable: true },
  { key: 'study_period', label: 'Duration', sortable: true },
  { key: 'country', label: 'Country', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'campus_name', label: 'Campus', sortable: true },
  { key: 'location', label: 'Location', sortable: true },
  { key: 'currency_code', label: 'Currency', sortable: true },
  { key: 'pricing', label: 'Tuition & Pricing', sortable: false },
  { key: 'deposit_amount', label: 'Deposit', sortable: true },
  { key: 'deposit_info', label: 'Deposit Info', sortable: false },
  { key: 'foundation_fee', label: 'Foundation Fee', sortable: true },
  { key: 'foundation_info', label: 'Foundation Info', sortable: false },
  { key: 'official_website', label: 'Website', sortable: false },
  { key: 'remarks', label: 'Remarks', sortable: false },
];

function SortIcon({ direction }) {
  if (!direction) {
    return <span aria-hidden="true" className="ml-1 text-slate-300 font-normal">↕</span>;
  }
  return (
    <span aria-hidden="true" className="ml-1 text-rose-600 font-bold">
      {direction === 'asc' ? '↑' : '↓'}
    </span>
  );
}

/**
 * Renders pricing standard vs discounted tuition badges if available
 */
function PricingCell({ pricing, currency }) {
  if (!Array.isArray(pricing) || pricing.length === 0) {
    return <span className="text-slate-400">—</span>;
  }

  return (
    <div className="space-y-1 max-w-xs">
      {pricing.map((item, idx) => {
        const hasDiscount =
          item.discountedTuition &&
          item.standardTuition &&
          item.discountedTuition !== item.standardTuition;

        return (
          <div key={idx} className="flex items-center gap-1.5 text-[11px] leading-tight">
            {item.period && (
              <span className="text-slate-500 font-medium">{item.period}:</span>
            )}
            {hasDiscount ? (
              <>
                <span className="line-through text-slate-400">
                  {item.standardTuition}
                </span>
                <span className="font-bold text-rose-800 bg-rose-50 border border-rose-200/80 px-1.5 py-0.5 rounded text-[10px]">
                  {item.discountedTuition} {currency ?? ''}
                </span>
              </>
            ) : (
              <span className="font-semibold text-slate-800">
                {item.discountedTuition || item.standardTuition || '—'} {currency ?? ''}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * @param {Object} props
 * @param {Array} props.programs - Array of program rows
 * @param {number} props.count - Total count (for display)
 */
export function ProgramsTable({ programs, count }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [selectedUniversityId, setSelectedUniversityId] = useState(null);
  const [selectedInstitutionName, setSelectedInstitutionName] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  const currentSortBy = searchParams.get('sortBy') ?? 'institution';
  const currentSortDir = searchParams.get('sortDir') ?? 'asc';

  const handleSort = useCallback(
    (colKey) => {
      const params = new URLSearchParams(searchParams.toString());
      if (params.get('sortBy') === colKey) {
        params.set('sortDir', currentSortDir === 'asc' ? 'desc' : 'asc');
      } else {
        params.set('sortBy', colKey);
        params.set('sortDir', 'asc');
      }
      params.delete('page');
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [router, pathname, searchParams, currentSortDir]
  );

  const handleRowClick = useCallback((program) => {
    if (program.institution_id) {
      setSelectedUniversityId(program.institution_id);
      setSelectedInstitutionName(program.institution ?? null);
    }
  }, []);

  if (programs.length === 0) {
    return (
      <div role="status" className="rounded-2xl border border-slate-200/80 bg-white/80 p-12 text-center text-sm text-slate-500 shadow-sm">
        No programs match your current filters. Try adjusting or clearing them.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header bar showing count, pending indicator & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-600 px-1 font-medium gap-2">
        {/* aria-live so screen readers announce filter result changes */}
        <div aria-live="polite" aria-atomic="true">
          Showing <span className="font-extrabold text-slate-900">{count.toLocaleString()}</span> matching programs
          {isPending && (
            <span className="ml-2.5 inline-flex items-center gap-1.5 text-rose-600 font-semibold">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-ping" />
              Updating results…
            </span>
          )}
        </div>

        {/* View Switcher segmented control */}
        <div className="flex items-center gap-3">
          <span className="text-slate-400 text-xs hidden sm:inline" aria-hidden="true">
            Click any card for details
          </span>
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex rounded-xl bg-white/60 backdrop-blur-md p-1 border border-white/80 shadow-2xs"
          >
            <button
              id="view-grid"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all ${
                viewMode === 'grid'
                  ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white font-extrabold shadow-sm shadow-rose-600/20'
                  : 'text-slate-600 hover:text-slate-900 font-medium'
              }`}
            >
              <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              Grid Cards
            </button>
            <button
              id="view-table"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-all ${
                viewMode === 'table'
                  ? 'bg-gradient-to-r from-rose-600 to-rose-700 text-white font-extrabold shadow-sm shadow-rose-600/20'
                  : 'text-slate-600 hover:text-slate-900 font-medium'
              }`}
            >
              <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Table View
            </button>
          </div>
        </div>
      </div>

      {/* Grid Cards View */}
      {viewMode === 'grid' ? (
        <div className="space-y-3.5" role="list" aria-label="Program results">
          {programs.map((program) => (
            <div key={program.program_id ?? program.id} role="listitem" className="program-card-item">
              <ProgramCard
                program={program}
                onClick={() => handleRowClick(program)}
              />
            </div>
          ))}
        </div>
      ) : (
        /* Compressed Table View */
        <div className="overflow-x-auto rounded-3xl border border-white/80 bg-white/70 backdrop-blur-2xl shadow-lg scrollbar-thin">
          <table className="min-w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-100/90 text-slate-700 uppercase tracking-wider font-extrabold text-[10px]">
                {COLUMNS.map((col) => {
                  const isSorted = currentSortBy === col.key;
                  const ariaSort = !col.sortable
                    ? undefined
                    : isSorted
                    ? currentSortDir === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : 'none';
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      className={`py-2.5 px-3 border-b-2 border-r border-slate-200/80 last:border-r-0 whitespace-nowrap ${
                        col.sortable
                          ? 'cursor-pointer select-none hover:bg-slate-200/70 hover:text-rose-700 transition-colors'
                          : ''
                      }`}
                      onClick={col.sortable ? () => handleSort(col.key) : undefined}
                      onKeyDown={
                        col.sortable
                          ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSort(col.key); } }
                          : undefined
                      }
                      tabIndex={col.sortable ? 0 : undefined}
                    >
                      <div className="flex items-center gap-1">
                        <span>{col.label}</span>
                        {col.sortable && (
                          <SortIcon
                            direction={isSorted ? currentSortDir : null}
                          />
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white/90 font-medium text-slate-800">
              {programs.map((program) => (
                <tr
                  key={program.program_id ?? program.id}
                  id={`program-row-${program.program_id ?? program.id}`}
                  onClick={() => handleRowClick(program)}
                  onMouseEnter={() => program.institution_id && prefetchUniversity(program.institution_id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleRowClick(program); } }}
                  tabIndex={0}
                  role="row"
                  aria-label={`${program.title ?? 'Program'} at ${program.institution ?? 'University'} — press Enter to view details`}
                  className="cursor-pointer transition-colors hover:bg-rose-50/50 active:bg-rose-100/60 focus:outline-none focus-visible:bg-rose-50/70"
                >
                  {/* 1. University */}
                  <td className="py-2 px-3 border-r border-slate-100 font-bold text-slate-900 whitespace-nowrap">
                    {program.institution ?? '—'}
                  </td>

                  {/* 2. Program Title */}
                  <td className="py-2 px-3 border-r border-slate-100 text-rose-950 font-semibold whitespace-nowrap">
                    {program.title ?? '—'}
                  </td>

                  {/* 3. Faculty */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-600 whitespace-nowrap">
                    {program.academic_unit ?? '—'}
                  </td>

                  {/* 4. Degree */}
                  <td className="py-2 px-3 border-r border-slate-100 whitespace-nowrap">
                    {program.qualification ? (
                      <span className="inline-block bg-slate-100 text-slate-700 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-slate-200">
                        {program.qualification}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>

                  {/* 5. Language */}
                  <td className="py-2 px-3 border-r border-slate-100 whitespace-nowrap">
                    {program.instruction_language ? (
                      <span className="inline-block bg-rose-50 text-rose-800 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-rose-200/80">
                        {program.instruction_language}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>

                  {/* 6. Duration */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-600 whitespace-nowrap">
                    {program.study_period ?? '—'}
                  </td>

                  {/* 7. Country */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-700 whitespace-nowrap">
                    {program.country ?? '—'}
                  </td>

                  {/* 8. City */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-700 whitespace-nowrap">
                    {program.city ?? '—'}
                  </td>

                  {/* 9. Campus */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-600 whitespace-nowrap">
                    {program.campus_name ?? '—'}
                  </td>

                  {/* 10. Location */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-600 whitespace-nowrap">
                    {program.location ?? '—'}
                  </td>

                  {/* 11. Currency */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-600 font-semibold whitespace-nowrap">
                    {program.currency_code ?? '—'}
                  </td>

                  {/* 12. Tuition & Pricing */}
                  <td className="py-2 px-3 border-r border-slate-100 whitespace-nowrap">
                    <PricingCell
                      pricing={program.pricing}
                      currency={program.currency_code}
                    />
                  </td>

                  {/* 13. Deposit */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-700 whitespace-nowrap">
                    {program.deposit_amount
                      ? `${program.deposit_amount} ${program.currency_code ?? ''}`
                      : '—'}
                  </td>

                  {/* 14. Deposit Info */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-600 whitespace-nowrap max-w-xs truncate" title={program.deposit_info}>
                    {program.deposit_info ?? '—'}
                  </td>

                  {/* 15. Foundation Fee */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-700 whitespace-nowrap">
                    {program.foundation_fee
                      ? `${program.foundation_fee} ${program.currency_code ?? ''}`
                      : '—'}
                  </td>

                  {/* 16. Foundation Info */}
                  <td className="py-2 px-3 border-r border-slate-100 text-slate-600 whitespace-nowrap max-w-xs truncate" title={program.foundation_info}>
                    {program.foundation_info ?? '—'}
                  </td>

                  {/* 17. Website */}
                  <td className="py-2 px-3 border-r border-slate-100 whitespace-nowrap">
                    {program.official_website ? (
                      <a
                        href={
                          /^https?:\/\//.test(program.official_website)
                            ? program.official_website
                            : `https://${program.official_website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-rose-600 underline hover:text-rose-800 font-bold"
                      >
                        Visit
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>

                  {/* 18. Remarks */}
                  <td className="py-2 px-3 text-slate-600 whitespace-nowrap max-w-xs truncate" title={program.remarks}>
                    {program.remarks ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* University detail modal */}
      {selectedUniversityId && (
        <UniversityModal
          universityId={selectedUniversityId}
          institutionName={selectedInstitutionName}
          onClose={() => { setSelectedUniversityId(null); setSelectedInstitutionName(null); }}
        />
      )}
    </div>
  );
}
