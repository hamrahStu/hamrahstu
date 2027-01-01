/**
 * app/dashboard/universities/[id]/page.jsx
 *
 * Server Component: University detail page.
 *
 * Performance characteristics vs. the old modal approach:
 * - Data is fetched on the server — the browser receives fully-rendered HTML
 *   with no client-side spinner or "loading" flash.
 * - Next.js Link prefetching means hovering a card pre-fetches this page
 *   before the click, giving near-instant perceived navigation.
 * - Tab switching is scroll-based (UniversityDetailTabs) — no React
 *   state remount, no jank on Beykent's large score tables.
 */

import { brandColors } from '../../../../lib/brandColors';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getUniversityById } from '../../../../lib/db/universities';
import { UniversityDetailTabs } from '../../../../components/dashboard/UniversityDetailTabs.jsx';
import { BackButton } from '../../../../components/dashboard/BackButton.jsx';

/** Shared Tailwind classes for rendering legacy scraped HTML tables */
const htmlTableClasses = `
  university-html-content prose prose-sm max-w-none text-slate-800
  [&_table]:w-full [&_table]:my-3 [&_table]:border-separate [&_table]:border-spacing-0 [&_table]:rounded-2xl [&_table]:overflow-hidden [&_table]:border [&_table]:border-rose-200/80 [&_table]:bg-white/50 [&_table]:backdrop-blur-md [&_table]:shadow-xs
  [&_th]:bg-rose-50/80 [&_th]:backdrop-blur-xs [&_th]:text-rose-950 [&_th]:font-extrabold [&_th]:text-xs [&_th]:uppercase [&_th]:tracking-wider [&_th]:py-3 [&_th]:px-4 [&_th]:border-b-2 [&_th]:border-rose-200/80 [&_th]:text-left
  [&_td]:py-2.5 [&_td]:px-4 [&_td]:text-xs [&_td]:text-slate-700 [&_td]:border-b [&_td]:border-slate-200/60 [&_td]:bg-white/60 [&_td]:backdrop-blur-xs [&_tr:last-child_td]:border-b-0
  [&_td_span]:!color-inherit [&_td_font]:!color-inherit [&_th_span]:!color-inherit [&_a]:text-rose-600 [&_a]:font-bold [&_a]:underline font-sans
`;

function SectionHeading({ children }) {
  return (
    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-2 mb-3">
      <span className="h-2 w-2 rounded-full bg-rose-600 flex-shrink-0" />
      {children}
    </h2>
  );
}

/**
 * @param {{ params: Promise<{ id: string }> }} props
 */
export default async function UniversityDetailPage({ params }) {
  const { id } = await params;

  if (!id || isNaN(Number(id))) notFound();

  const { data: university, error } = await getUniversityById(id);

  if (error || !university) notFound();

  // Compute which sections have content (for the tab bar)
  const keyPolicies = [
    { label: 'Preparatory Year', value: university.preparatory_year },
    { label: 'Deposit Info', value: university.deposit },
    { label: 'Brothers Discount', value: university.brothers_discount },
    { label: 'Cash Discount', value: university.cash_discount },
    { label: 'Installment Payment', value: university.installment_payment },
  ].filter((item) => Boolean(item.value));

  const availableSections = [
    keyPolicies.length > 0 && 'section-policies',
    university.important_dates && 'section-dates',
    (university.exam_dates || university.exam_score) && 'section-exams',
    university.required_documents && 'section-documents',
    Array.isArray(university.additional_fields) &&
      university.additional_fields.some((f) => f.content) &&
      'section-additional',
  ].filter(Boolean);

  const websiteHref = university.website
    ? /^https?:\/\//.test(university.website)
      ? university.website
      : `https://${university.website}`
    : null;

  return (
    <div className="min-h-screen bg-ambient-mesh">
      {/* ── Hero Header ── */}
      <div className="bg-gradient-to-r from-rose-700 via-rose-600 to-rose-700 text-white shadow-md">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-8 py-8">
          {/* Back navigation */}
          <BackButton />

          <div className="mt-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* University emblem */}
            <div
              aria-hidden="true"
              className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-inner flex-shrink-0"
            >
              <svg aria-hidden="true" className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {university.name}
              </h1>

              <div className="flex flex-wrap items-center gap-2">
                {(university.city || university.country) && (
                  <span className="inline-flex items-center gap-1 bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-semibold px-3 py-1 rounded-full">
                    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {[university.city, university.country].filter(Boolean).join(', ')}
                  </span>
                )}

                {websiteHref && (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Visit ${university.name} website (opens in new tab)`}
                    className="inline-flex items-center gap-1.5 bg-white/95 border border-white/40 text-rose-900 hover:bg-white text-xs font-extrabold px-3.5 py-1 rounded-full transition-all shadow-sm"
                  >
                    <span>Visit Website</span>
                    <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Sticky Tab Navigation ── */}
      <UniversityDetailTabs availableSections={availableSections} />

      {/* ── Content ── */}
      <div className="mx-auto max-w-screen-xl px-4 sm:px-8 py-8 space-y-12">

        {/* 1. Key Policies & Payment Terms */}
        {keyPolicies.length > 0 && (
          <section id="section-policies" className="scroll-mt-24 space-y-4">
            <SectionHeading>Key Policies &amp; Payment Terms</SectionHeading>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {keyPolicies.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-rose-100/80 bg-white/70 backdrop-blur-md p-5 shadow-sm space-y-1.5 hover:bg-white/90 transition-all"
                >
                  <span className="text-[11px] font-extrabold text-rose-900 uppercase tracking-wider block">
                    {item.label}
                  </span>
                  <div
                    className="university-html-content text-xs text-slate-700 font-medium leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: brandColors(item.value) }}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 2. Important Dates */}
        {university.important_dates && (
          <section id="section-dates" className="scroll-mt-24 space-y-4">
            <SectionHeading>Important Dates</SectionHeading>
            <div
              className={htmlTableClasses}
              dangerouslySetInnerHTML={{ __html: brandColors(university.important_dates) }}
            />
          </section>
        )}

        {/* 3. Exams & Scores — both subsections always rendered in DOM */}
        {(university.exam_dates || university.exam_score) && (
          <section id="section-exams" className="scroll-mt-24 space-y-6">
            <SectionHeading>Exams &amp; Scores</SectionHeading>

            {university.exam_dates && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Exam Schedule &amp; Dates
                </h3>
                <div
                  className={htmlTableClasses}
                  dangerouslySetInnerHTML={{ __html: brandColors(university.exam_dates) }}
                />
              </div>
            )}

            {university.exam_score && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Exam Score Requirements
                </h3>
                <div
                  className={htmlTableClasses}
                  dangerouslySetInnerHTML={{ __html: brandColors(university.exam_score) }}
                />
              </div>
            )}
          </section>
        )}

        {/* 4. Required Documents */}
        {university.required_documents && (
          <section id="section-documents" className="scroll-mt-24 space-y-4">
            <SectionHeading>Required Application Documents &amp; Fees</SectionHeading>
            <div
              className={htmlTableClasses}
              dangerouslySetInnerHTML={{ __html: brandColors(university.required_documents) }}
            />
          </section>
        )}

        {/* 5. Additional Information */}
        {Array.isArray(university.additional_fields) &&
          university.additional_fields.some((f) => f.content) && (
            <section id="section-additional" className="scroll-mt-24 space-y-4">
              <SectionHeading>Additional Information</SectionHeading>
              <div className="space-y-5">
                {university.additional_fields
                  .filter((f) => f.content)
                  .map((field) => (
                    <div
                      key={field.fieldId}
                      id={`field-${field.fieldId}`}
                      className="rounded-2xl border border-white/80 bg-white/70 backdrop-blur-md p-5 space-y-3 shadow-sm"
                    >
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        {field.name}
                      </h3>
                      <div
                        className={htmlTableClasses}
                        dangerouslySetInnerHTML={{ __html: brandColors(field.content) }}
                      />
                    </div>
                  ))}
              </div>
            </section>
          )}
      </div>
    </div>
  );
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const { data: university } = await getUniversityById(id);
  if (!university) return { title: 'University — HD Education' };
  return {
    title: `${university.name} — HD Education`,
    description: `View details, exam scores, required documents, and policies for ${university.name}.`,
  };
}
