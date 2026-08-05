/**
 * components/dashboard/ProgramCard.js
 *
 * Client Component: Program card matching the reference structure (input_file_0.png).
 *
 * Layout:
 * - Left section: Program title, language (e.g. (Turkish)), Available green badge
 * - Middle section: University seal/logo emblem, BEYKENT UNIVERSITY, website link
 * - Right section: Faculty, Degree, Years, Deposit Fee for Visa, Language Course Fee,
 *   [Term] Full Semester (with strikethrough standard tuition & bold crimson discounted price), Cash Fees
 *
 * Accessibility:
 * - The card is keyboard-focusable and activatable with Enter or Space.
 * - All decorative SVGs are aria-hidden.
 * - External links include aria-label.
 *
 * Navigation:
 * - Clicking the card navigates to /dashboard/universities/[id] (full-page detail view).
 * - Next.js Link prefetches the university page on hover — zero perceived latency.
 */

'use client';

import { memo } from 'react';
import Link from 'next/link';

/**
 * Helper to generate a deterministic initials avatar color/badge for university emblem
 */
function UniversityEmblem({ name = '' }) {
  const initials = name
    ? name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
    : 'UN';

  return (
    <div
      aria-hidden="true"
      className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-rose-700 text-white font-extrabold text-base shadow-sm shadow-rose-600/30 flex-shrink-0"
    >
      {initials}
    </div>
  );
}

/**
 * Helper to format price numbers with commas (e.g., 5100 -> 5,100)
 */
function formatAmount(val) {
  if (!val) return '—';
  const num = parseFloat(String(val).replace(/,/g, ''));
  if (isNaN(num)) return val;
  return num.toLocaleString();
}

/**
 * @param {Object} props
 * @param {Object} props.program - Single program object
 */
export const ProgramCard = memo(function ProgramCard({ program }) {
  const currency = program.currency_code ?? 'USD';

  // Extract pricing array items if available
  const pricingList = Array.isArray(program.pricing) ? program.pricing : [];
  const primaryPricing = pricingList[0] ?? null;

  // Extract availability badge
  const availability = primaryPricing?.availability ?? 'Available';

  // Compute pricing details
  const standardTuition = primaryPricing?.standardTuition ?? null;
  const discountedTuition = primaryPricing?.discountedTuition ?? null;
  const cashPaymentAmount = primaryPricing?.cashPaymentAmount ?? null;
  const termLabel = primaryPricing?.academicTerm ?? '2026 Full Semester';

  const hasDiscount =
    discountedTuition && standardTuition && discountedTuition !== standardTuition;

  // Format website display URL without protocol
  const displayWebsite = program.official_website
    ? program.official_website.replace(/^https?:\/\//, '').replace(/\/$/, '')
    : null;

  // Ensure URL always has a protocol so it opens as an external link,
  // not a relative path on this domain (e.g. "www.foo.com" → "https://www.foo.com")
  const websiteHref = program.official_website
    ? /^https?:\/\//.test(program.official_website)
      ? program.official_website
      : `https://${program.official_website}`
    : null;

  const locationText = [program.city, program.country].filter(Boolean).join(', ');

  // Link href for the university detail page
  const universityHref = program.institution_id
    ? `/dashboard/universities/${program.institution_id}`
    : null;

  // Shared card class
  const cardClass =
    'group relative rounded-3xl border border-white/80 bg-white/70 backdrop-blur-sm p-6 shadow-[0_8px_30px_rgb(15,23,42,0.04)] hover:shadow-[0_12px_40px_-4px_rgba(225,29,72,0.14)] hover:border-rose-300/80 hover:bg-white/85 transition-all duration-300 cursor-pointer text-slate-800 min-h-[220px] flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/50 focus-visible:ring-offset-2';

  const inner = (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      {/* Left Column (Cols 1-4): Program Title, Language, Status & Location */}
      <div className="md:col-span-4 flex flex-col justify-between space-y-4">
        <div className="space-y-1">
          <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-rose-600 transition-colors leading-tight">
            {program.title ?? '—'}
          </h3>
          {program.instruction_language && (
            <p className="text-xs text-slate-400 font-medium">
              ({program.instruction_language})
            </p>
          )}
        </div>

        <div>
          {(() => {
            const statusKey = availability?.toLowerCase?.() ?? '';
            const isClosed = statusKey === 'closed';
            const isQuotaFull = statusKey === 'quota full';
            const badgeCls = isClosed
              ? 'bg-red-50/80 text-red-800 border-red-200/80'
              : isQuotaFull
              ? 'bg-orange-50/80 text-orange-800 border-orange-200/80'
              : 'bg-emerald-50/80 text-emerald-800 border-emerald-200/80';
            const dotCls = isClosed
              ? 'bg-red-500'
              : isQuotaFull
              ? 'bg-orange-500'
              : 'bg-emerald-500';
            return (
              <span className={`inline-flex items-center gap-1.5 backdrop-blur-xs border px-3 py-1 rounded-full text-xs font-bold shadow-2xs ${badgeCls}`}>
                {/* Decorative status dot — hidden from screen readers */}
                <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full animate-status-pulse ${dotCls}`} />
                {availability}
              </span>
            );
          })()}
        </div>

        {locationText && (
          <div className="pt-4 flex items-center gap-1.5 text-xs text-slate-400 font-medium">
            <svg aria-hidden="true" className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>{locationText}</span>
          </div>
        )}
      </div>

      {/* Middle Column (Cols 5-8): University Logo, Name & Website */}
      <div className="md:col-span-4 flex flex-col items-center justify-center text-center space-y-2.5 md:border-x md:border-slate-200/60 px-6 py-2">
        <UniversityEmblem name={program.institution} />
        <div className="space-y-1 w-full">
          <h4 className="text-xs font-extrabold tracking-wider text-slate-900 uppercase">
            {program.institution ?? '—'}
          </h4>
          {program.official_website ? (
            /* Must be a <button>, not <a>, because this is nested inside a <Link> (<a>).
               An <a> inside an <a> is invalid HTML and causes hydration errors. */
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.open(websiteHref, '_blank', 'noopener,noreferrer');
              }}
              aria-label={`Visit ${program.institution ?? 'university'} website (opens in new tab)`}
              className="inline-flex items-center gap-1 text-xs text-rose-600 font-bold hover:text-rose-700 hover:underline justify-center max-w-full truncate"
            >
              <svg aria-hidden="true" className="h-3.5 w-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
              </svg>
              <span className="truncate">{displayWebsite ?? program.official_website}</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Right Column (Cols 9-12): Academic & Pricing Key-Value Specs */}
      <div className="md:col-span-4 space-y-1.5 text-xs text-slate-500 font-medium">
        {/* Faculty */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Faculty</span>
          <span className="font-bold text-slate-900 text-right truncate max-w-[200px]" title={program.academic_unit}>
            {program.academic_unit ?? '—'}
          </span>
        </div>

        {/* Degree */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Degree</span>
          <span className="font-bold text-slate-900 text-right">
            {program.qualification ?? '—'}
          </span>
        </div>

        {/* Years */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-500">Years</span>
          <span className="font-bold text-slate-900 text-right">
            {program.study_period ?? '—'}
          </span>
        </div>

        {/* Deposit Fee */}
        {program.deposit_amount ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Deposit Fee for Visa</span>
            <span className="font-bold text-slate-900 text-right">
              {formatAmount(program.deposit_amount)} {currency}
            </span>
          </div>
        ) : null}

        {/* Prep School Fee */}
        {program.foundation_fee ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Language Course Fee</span>
            <span className="font-bold text-slate-900 text-right">
              {formatAmount(program.foundation_fee)} {currency}
            </span>
          </div>
        ) : null}

        <div className="border-t border-slate-200/60 my-2 pt-2 space-y-2">
          {/* Term Pricing */}
          {(discountedTuition || standardTuition) && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-rose-600 text-xs">{termLabel}</span>
              <div className="flex items-center gap-1.5">
                {hasDiscount ? (
                  <span className="line-through text-slate-400 text-xs">
                    {formatAmount(standardTuition)}
                  </span>
                ) : null}
                <span className="font-extrabold text-slate-900 text-xs">
                  {formatAmount(discountedTuition || standardTuition)} {currency}
                </span>
              </div>
            </div>
          )}

          {/* Cash Fees Tinted Box */}
          {cashPaymentAmount && cashPaymentAmount !== '0' ? (
            <div className="rounded-2xl bg-gradient-to-r from-amber-50/90 to-amber-100/60 backdrop-blur-xs border border-amber-200/80 px-3.5 py-2.5 flex items-center justify-between mt-2 shadow-2xs">
              <span className="font-bold text-xs text-amber-950">Cash Fees</span>
              <span className="font-extrabold text-xs text-rose-700">
                {formatAmount(cashPaymentAmount)} {currency}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );

  if (universityHref) {
    return (
      <Link
        href={universityHref}
        prefetch={true}
        aria-label={`${program.title ?? 'Program'} at ${program.institution ?? 'University'} — click to view university details`}
        className={cardClass}
      >
        {inner}
      </Link>
    );
  }

  // Fallback: no institution_id, render as plain article
  return (
    <article
      aria-label={`${program.title ?? 'Program'} at ${program.institution ?? 'University'}`}
      className={cardClass}
    >
      {inner}
    </article>
  );
});
