/**
 * components/dashboard/Pagination.js
 *
 * Client Component: Page navigation controls.
 * Uses URL search params so the server component re-fetches the correct page.
 */

'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback, useTransition } from 'react';

/**
 * @param {Object} props
 * @param {number} props.currentPage - 1-based current page
 * @param {number} props.totalCount  - Total number of records
 * @param {number} props.pageSize    - Records per page
 */
export function Pagination({ currentPage, totalCount, pageSize }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const totalPages = Math.ceil(totalCount / pageSize);

  if (totalPages <= 1) return null;

  const goToPage = useCallback(
    (page) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set('page', String(page));
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    },
    [router, pathname, searchParams]
  );

  // Build page window: show up to 7 page buttons centered around current
  function getPageNumbers() {
    const delta = 3;
    const range = [];
    const rangeWithDots = [];
    let l;

    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= currentPage - delta && i <= currentPage + delta)) {
        range.push(i);
      }
    }

    for (let i = 0; i < range.length; i++) {
      if (l) {
        if (range[i] - l === 2) {
          rangeWithDots.push(l + 1);
        } else if (range[i] - l !== 1) {
          rangeWithDots.push('...');
        }
      }
      rangeWithDots.push(range[i]);
      l = range[i];
    }

    return rangeWithDots;
  }

  const pages = getPageNumbers();
  const btnBase =
    'px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all focus:outline-none focus:ring-2 focus:ring-red-500/20';
  const btnActive = 'bg-red-600 border-red-600 text-white shadow-xs hover:bg-red-700';
  const btnInactive = 'border-gray-300 text-gray-700 bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200';
  const btnDisabled = 'opacity-40 cursor-not-allowed bg-gray-50 border-gray-200 text-gray-400';

  return (
    <nav
      id="pagination"
      aria-label="Pagination"
      className="flex items-center justify-between pt-2"
    >
      <div className="text-sm text-gray-500">
        Page {currentPage} of {totalPages.toLocaleString()} (
        {totalCount.toLocaleString()} total)
      </div>

      <div className="flex items-center gap-1">
        {/* Previous */}
        <button
          id="pagination-prev"
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage <= 1 || isPending}
          aria-label="Previous page"
          className={`${btnBase} ${currentPage <= 1 ? btnDisabled : btnInactive}`}
        >
          ← Prev
        </button>

        {/* Page numbers */}
        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`dots-${i}`} className="px-2 text-gray-400">
              …
            </span>
          ) : (
            <button
              key={p}
              id={`pagination-page-${p}`}
              onClick={() => goToPage(p)}
              disabled={isPending}
              aria-label={`Page ${p}`}
              aria-current={p === currentPage ? 'page' : undefined}
              className={`${btnBase} ${p === currentPage ? btnActive : btnInactive}`}
            >
              {p}
            </button>
          )
        )}

        {/* Next */}
        <button
          id="pagination-next"
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage >= totalPages || isPending}
          aria-label="Next page"
          className={`${btnBase} ${currentPage >= totalPages ? btnDisabled : btnInactive}`}
        >
          Next →
        </button>
      </div>
    </nav>
  );
}
