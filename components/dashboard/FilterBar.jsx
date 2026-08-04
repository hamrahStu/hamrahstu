/**
 * components/dashboard/FilterBar.jsx
 *
 * Client Component: Filter bar for the dashboard.
 *
 * Each filter selection updates URL search params, which triggers the
 * Server Component (dashboard/page.js) to re-fetch filtered data from PostgreSQL.
 * Nothing is downloaded to the browser — all filtering is server-side.
 *
 * Multi-select: each filter stores a comma-separated list of values in the URL.
 *
 * Performance: filter state is held locally (pendingFilters) so chips appear
 * instantly on every click. A single debounced router.push fires 400ms after
 * the last interaction — multiple rapid selections produce only ONE server request.
 */

'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback, useRef, useTransition, useState, useEffect } from 'react';
import { Spinner } from '../ui/Spinner.jsx';
import { MultiCombobox } from '../ui/MultiCombobox.jsx';

/** Keys that drive the multi-select filter comboboxes */
const FILTER_KEYS = [
  'university',
  'faculty',
  'program',
  'degree',
  'language',
  'country',
  'city',
  'studyPeriod',
  'currency',
];

/**
 * Read the initial filter values from URL search params into a plain object.
 */
function readFiltersFromParams(searchParams) {
  const out = {};
  for (const key of FILTER_KEYS) {
    out[key] = searchParams.get(key) ?? '';
  }
  return out;
}

/**
 * @param {Object} props
 * @param {Object} props.options - Filter option arrays from getFilterOptions()
 */
export function FilterBar({ options }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // ---------------------------------------------------------------------------
  // Local pending filter state — updated instantly on every chip click so the
  // UI feels responsive. A debounced flush then pushes it to the URL.
  // ---------------------------------------------------------------------------
  const [pendingFilters, setPendingFilters] = useState(() =>
    readFiltersFromParams(searchParams)
  );

  // Keep pendingFilters in sync when the URL changes from an external source
  // (e.g. browser back/forward, Reset button, or the search input).
  useEffect(() => {
    setPendingFilters(readFiltersFromParams(searchParams));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  // Debounce ref — cleared on every new selection
  const flushTimerRef = useRef(null);

  /**
   * Flush the current pendingFilters to the URL.
   * Called once, 400ms after the last onChange — collapsing N clicks → 1 push.
   */
  const flushToUrl = useCallback(
    (filters) => {
      const params = new URLSearchParams(searchParams.toString());

      // Apply every filter key from the snapshot
      for (const key of FILTER_KEYS) {
        const val = filters[key];
        if (val) {
          params.set(key, val);
        } else {
          params.delete(key);
        }
      }
      params.delete('page'); // Reset to page 1 on filter change

      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [router, pathname, searchParams]
  );

  /**
   * Called by MultiCombobox on every selection toggle.
   * 1. Updates local state immediately → chip appears/disappears instantly.
   * 2. Resets the debounce timer → URL push deferred by 400ms.
   */
  const handleFilterChange = useCallback(
    (key, val) => {
      setPendingFilters((prev) => {
        const next = { ...prev, [key]: val };

        // Debounce the URL flush with the latest snapshot
        if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
        flushTimerRef.current = setTimeout(() => flushToUrl(next), 400);

        return next;
      });
    },
    [flushToUrl]
  );

  // ---------------------------------------------------------------------------
  // Search input — has its own debounce (operates directly on URL, not via
  // pendingFilters, because it's a text field rather than a multi-select).
  // ---------------------------------------------------------------------------
  const searchDebounceRef = useRef(null);

  const handleSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = setTimeout(() => {
        const params = new URLSearchParams(searchParams.toString());
        if (value) {
          params.set('search', value);
        } else {
          params.delete('search');
        }
        params.delete('page');
        startTransition(() => router.push(`${pathname}?${params.toString()}`));
      }, 400);
    },
    [router, pathname, searchParams]
  );

  const filters = [
    { key: 'university', label: 'University', options: options.universities ?? [] },
    { key: 'faculty', label: 'Faculty', options: options.faculties ?? [] },
    { key: 'program', label: 'Program / Major', options: options.programs ?? [] },
    { key: 'degree', label: 'Degree', options: options.degrees ?? [] },
    { key: 'language', label: 'Language', options: options.languages ?? [] },
    { key: 'country', label: 'Country', options: options.countries ?? [] },
    { key: 'city', label: 'City', options: options.cities ?? [] },
    { key: 'studyPeriod', label: 'Study Period', options: options.studyPeriods ?? [] },
    { key: 'currency', label: 'Currency', options: options.currencies ?? [] },
  ];

  // Count active filters based on the committed URL (not pending local state)
  const activeFilterCount = Array.from(searchParams.keys()).filter(
    (k) => k !== 'page' && k !== 'sortBy' && k !== 'sortDir'
  ).length;

  return (
    <div className="space-y-4">
      {/* Search Input Bar */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          {isPending ? (
            <Spinner size="sm" className="text-rose-600" />
          ) : (
            <svg
              aria-hidden="true"
              className="h-4 w-4 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          )}
        </div>
        <input
          id="search-input"
          type="search"
          aria-label="Search by program title or university name"
          placeholder="Search by program title or university name..."
          defaultValue={searchParams.get('search') ?? ''}
          onChange={handleSearchChange}
          className="block w-full rounded-2xl border border-slate-200/90 bg-white/60 backdrop-blur-md py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 focus:border-rose-600 focus:bg-white/95 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all shadow-2xs"
        />
      </div>

      {/* Grid of filter searchable multi-select comboboxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filters.map(({ key, label, options: opts }) => (
          <div key={key} className="space-y-1">
            <label
              htmlFor={`filter-${key}`}
              className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500"
            >
              {label}
            </label>
            <MultiCombobox
              id={`filter-${key}`}
              value={pendingFilters[key] ?? ''}
              onChange={(val) => handleFilterChange(key, val)}
              options={opts}
              placeholder={`All ${label.replace('Program / Major', 'Programs / Majors')}s...`}
            />
          </div>
        ))}
      </div>

      {/* Footer controls: Active Filter Count & Reset Button */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-200/60 text-xs">
        <div aria-live="polite" aria-atomic="true" className="text-slate-500 font-medium flex items-center gap-1.5">
          <svg aria-hidden="true" className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
          {activeFilterCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-rose-700 font-bold bg-rose-50/90 backdrop-blur-xs px-2.5 py-1 rounded-full border border-rose-200/80 shadow-2xs">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-rose-600 animate-status-pulse" />
              {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''} applied
            </span>
          ) : (
            <span>Showing all filters</span>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            id="clear-filters"
            onClick={() => {
              if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
              setPendingFilters(readFiltersFromParams(new URLSearchParams()));
              startTransition(() => router.push(pathname));
            }}
            aria-label="Reset all filters"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/70 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50/90 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 transition-all shadow-2xs active:scale-95"
          >
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            Reset Filters
          </button>
        )}
      </div>
    </div>
  );
}
