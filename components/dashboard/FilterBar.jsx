/**
 * components/dashboard/FilterBar.js
 *
 * Client Component: Filter bar for the dashboard.
 *
 * Each filter selection updates URL search params, which triggers the
 * Server Component (dashboard/page.js) to re-fetch filtered data from PostgreSQL.
 * Nothing is downloaded to the browser — all filtering is server-side.
 */

'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback, useTransition } from 'react';
import { Spinner } from '../ui/Spinner.jsx';
import { Combobox } from '../ui/Combobox.jsx';

/**
 * @param {Object} props
 * @param {Object} props.options - Filter option arrays from getFilterOptions()
 */
export function FilterBar({ options }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Build a new URLSearchParams from the current ones, update a key, reset page
  const updateParam = useCallback(
    (key, value) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete('page'); // Reset to page 1 on filter change
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [router, pathname, searchParams]
  );

  const handleSearchChange = useCallback(
    (e) => {
      const value = e.target.value;
      clearTimeout(window.__searchDebounce);
      window.__searchDebounce = setTimeout(() => {
        updateParam('search', value);
      }, 400);
    },
    [updateParam]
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

  const activeFilterCount = Array.from(searchParams.keys()).filter(
    (k) => k !== 'page' && k !== 'sortBy' && k !== 'sortDir'
  ).length;

  return (
    <div className="space-y-4">
      {/* Search Input Bar */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
          {isPending ? (
            <Spinner size="sm" className="text-red-600" />
          ) : (
            <svg
              className="h-4 w-4 text-gray-400"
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
          placeholder="Search by program title or university name..."
          defaultValue={searchParams.get('search') ?? ''}
          onChange={handleSearchChange}
          className="block w-full rounded-2xl border border-gray-200/80 bg-white/50 backdrop-blur-md py-2.5 pl-10 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:border-red-600 focus:bg-white/90 focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all shadow-2xs"
        />
      </div>

      {/* Grid of filter searchable comboboxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filters.map(({ key, label, options: opts }) => (
          <div key={key} className="space-y-1">
            <label
              htmlFor={`filter-${key}`}
              className="block text-[10px] font-extrabold uppercase tracking-wider text-gray-500"
            >
              {label}
            </label>
            <Combobox
              id={`filter-${key}`}
              value={searchParams.get(key) ?? ''}
              onChange={(val) => updateParam(key, val)}
              options={opts}
              placeholder={`All ${label.replace('Program / Major', 'Programs / Majors')}s...`}
            />
          </div>
        ))}
      </div>

      {/* Footer controls: Active Filter Count & Reset Button */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-200/50 text-xs">
        <div className="text-gray-500 font-medium flex items-center gap-1.5">
          <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
          {activeFilterCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-red-700 font-semibold bg-red-50/80 backdrop-blur-xs px-2.5 py-1 rounded-full border border-red-100/80 shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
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
              startTransition(() => router.push(pathname));
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200/80 bg-white/60 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:border-red-200 hover:bg-red-50/80 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all shadow-2xs"
          >
            <svg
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
