/**
 * components/dashboard/UniversityModal.js
 *
 * Client Component: Redesigned modal showing full university details.
 * Features a modern Red Theme header, responsive tab navigation,
 * custom styled HTML tables (overriding legacy scraped inline styles),
 * basic info cards, and keyboard/focus management.
 */

'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Spinner } from '../ui/Spinner.jsx';

const TABS = [
  { id: 'all', label: 'All Details', icon: '📋' },
  { id: 'dates', label: 'Important Dates', icon: '📅' },
  { id: 'exams', label: 'Exams & Scores', icon: '✍️' },
  { id: 'documents', label: 'Documents & Fees', icon: '📜' },
  { id: 'policies', label: 'Discounts & Policies', icon: '💳' },
  { id: 'additional', label: 'Additional Info', icon: '💡' },
];

/**
 * Scoped Tailwind / CSS classes for rendering HTML tables safely
 * with modern Red Theme borders, clean typography, and stripping legacy inline blue/orange text colors.
 */
const htmlTableClasses = `
  university-html-content prose prose-sm max-w-none text-gray-800
  [&_table]:w-full [&_table]:my-3 [&_table]:border-separate [&_table]:border-spacing-0 [&_table]:rounded-2xl [&_table]:overflow-hidden [&_table]:border [&_table]:border-red-100/70 [&_table]:bg-white/40 [&_table]:backdrop-blur-md [&_table]:shadow-xs
  [&_th]:bg-red-50/70 [&_th]:backdrop-blur-xs [&_th]:text-red-900 [&_th]:font-bold [&_th]:text-xs [&_th]:uppercase [&_th]:tracking-wider [&_th]:py-3 [&_th]:px-4 [&_th]:border-b-2 [&_th]:border-red-100/70 [&_th]:text-left
  [&_td]:py-2.5 [&_td]:px-4 [&_td]:text-xs [&_td]:text-gray-700 [&_td]:border-b [&_td]:border-gray-200/40 [&_td]:bg-white/50 [&_td]:backdrop-blur-xs [&_tr:last-child_td]:border-b-0 hover:[&_tr]:bg-red-50/40
  [&_td_span]:!color-inherit [&_td_font]:!color-inherit [&_th_span]:!color-inherit [&_a]:text-red-600 [&_a]:underline font-sans
`;

/**
 * @param {Object} props
 * @param {number} props.universityId - The institution_id from the program row
 * @param {Function} props.onClose    - Called when modal is dismissed
 */
export function UniversityModal({ universityId, onClose }) {
  const [university, setUniversity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const dialogRef = useRef(null);

  // Fetch university data
  useEffect(() => {
    if (!universityId) return;

    setLoading(true);
    setError(null);
    setUniversity(null);

    fetch(`/api/universities/${universityId}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
        } else {
          setUniversity(json.data);
        }
      })
      .catch(() => setError('Failed to load university details.'))
      .finally(() => setLoading(false));
  }, [universityId]);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  // Trap focus inside dialog
  useEffect(() => {
    if (dialogRef.current) {
      dialogRef.current.focus();
    }
  }, []);

  // Close on backdrop click
  const handleBackdropClick = useCallback(
    (e) => {
      if (e.target === e.currentTarget) onClose();
    },
    [onClose]
  );

  const keyPolicies = [
    { label: 'Preparatory Year', value: university?.preparatory_year },
    { label: 'Deposit Info', value: university?.deposit },
    { label: 'Brothers Discount', value: university?.brothers_discount },
    { label: 'Cash Discount', value: university?.cash_discount },
    { label: 'Installment Payment', value: university?.installment_payment },
  ].filter((item) => Boolean(item.value));

  return (
    <div
      id="university-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/40 backdrop-blur-md transition-all duration-200"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white/75 backdrop-blur-2xl shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] overflow-hidden border border-white/60 focus:outline-none ring-1 ring-black/5"
        id="university-modal"
      >
        {/* Header Hero Section - Glassy Red Theme */}
        <div className="bg-gradient-to-r from-red-600/90 via-red-600/85 to-rose-600/90 backdrop-blur-xl p-6 sm:p-8 text-white relative flex-shrink-0 shadow-md border-b border-white/20">
          {/* Close button */}
          <button
            id="modal-close"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-5 right-5 rounded-full p-2 bg-white/15 backdrop-blur-md hover:bg-white/25 text-white transition-colors focus:outline-none focus:ring-2 focus:ring-white/40"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pr-10">
            {/* Logo emblem */}
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-inner flex-shrink-0">
              <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>

            <div className="space-y-1.5">
              <h2
                id="modal-title"
                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white"
              >
                {loading ? 'Loading University Details…' : (university?.name ?? 'University Details')}
              </h2>

              {university && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(university.city || university.country) && (
                    <span className="inline-flex items-center gap-1 bg-white/20 backdrop-blur-md border border-white/30 text-white text-xs font-semibold px-3 py-1 rounded-full shadow-xs">
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      {[university.city, university.country].filter(Boolean).join(', ')}
                    </span>
                  )}

                  {university.website && (
                    <a
                      href={university.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 bg-white/90 backdrop-blur-md border border-white/40 text-red-800 hover:bg-white text-xs font-bold px-3.5 py-1 rounded-full transition-all shadow-xs"
                    >
                      <span>Visit Website</span>
                      <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Navigation Header */}
        {university && !loading && (
          <div className="flex overflow-x-auto border-b border-white/40 bg-white/40 backdrop-blur-md px-6 pt-2 gap-2 scrollbar-none flex-shrink-0">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-b-2 border-red-600 text-red-700 bg-white/80 backdrop-blur-md shadow-xs'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-gray-800">
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Spinner size="lg" className="text-red-600" />
              <p className="text-sm font-medium text-gray-500">Loading university information…</p>
            </div>
          )}

          {error && !loading && (
            <div className="rounded-2xl bg-red-50/80 backdrop-blur-md border border-red-200 p-5 text-sm text-red-800 space-y-1">
              <div className="font-bold flex items-center gap-2">
                <svg className="h-5 w-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Failed to load university
              </div>
              <div>{error}</div>
            </div>
          )}

          {university && !loading && (
            <>
              {/* Quick Policies & Discounts Cards (shown on 'all' or 'policies' tab) */}
              {(activeTab === 'all' || activeTab === 'policies') && keyPolicies.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    Key Policies & Payment Terms
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {keyPolicies.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-red-100/70 bg-white/50 backdrop-blur-md p-4 shadow-xs space-y-1 hover:bg-white/70 transition-all"
                      >
                        <span className="text-[11px] font-bold text-red-900 uppercase tracking-wider block">
                          {item.label}
                        </span>
                        <div
                          className="university-html-content text-xs text-gray-700 font-medium"
                          dangerouslySetInnerHTML={{ __html: item.value }}
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 1. Important Dates */}
              {(activeTab === 'all' || activeTab === 'dates') && university.important_dates && (
                <section id="modal-section-important_dates" className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    Important Dates
                  </h3>
                  <div
                    className={htmlTableClasses}
                    dangerouslySetInnerHTML={{ __html: university.important_dates }}
                  />
                </section>
              )}

              {/* 2. Exam Dates & Exam Score Requirements */}
              {(activeTab === 'all' || activeTab === 'exams') && (
                <>
                  {university.exam_dates && (
                    <section id="modal-section-exam_dates" className="space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-red-600" />
                        Exam Schedule & Dates
                      </h3>
                      <div
                        className={htmlTableClasses}
                        dangerouslySetInnerHTML={{ __html: university.exam_dates }}
                      />
                    </section>
                  )}

                  {university.exam_score && (
                    <section id="modal-section-exam_score" className="space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-red-600" />
                        Exam Score Requirements
                      </h3>
                      <div
                        className={htmlTableClasses}
                        dangerouslySetInnerHTML={{ __html: university.exam_score }}
                      />
                    </section>
                  )}
                </>
              )}

              {/* 3. Required Documents */}
              {(activeTab === 'all' || activeTab === 'documents') && university.required_documents && (
                <section id="modal-section-required_documents" className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-red-600" />
                    Required Application Documents
                  </h3>
                  <div
                    className={htmlTableClasses}
                    dangerouslySetInnerHTML={{ __html: university.required_documents }}
                  />
                </section>
              )}

              {/* 4. Additional Fields */}
              {(activeTab === 'all' || activeTab === 'additional') &&
                Array.isArray(university.additional_fields) &&
                university.additional_fields.some((f) => f.content) && (
                  <section id="modal-section-additional" className="space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-red-600" />
                      Additional Information
                    </h3>
                    <div className="space-y-4">
                      {university.additional_fields
                        .filter((f) => f.content)
                        .map((field) => (
                          <div
                            key={field.fieldId}
                            id={`modal-field-${field.fieldId}`}
                            className="rounded-2xl border border-white/60 bg-white/50 backdrop-blur-md p-4 space-y-2"
                          >
                            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                              {field.name}
                            </h4>
                            <div
                              className={htmlTableClasses}
                              dangerouslySetInnerHTML={{ __html: field.content }}
                            />
                          </div>
                        ))}
                    </div>
                  </section>
                )}
            </>
          )}
        </div>

        {/* Footer close button bar */}
        <div className="border-t border-white/40 bg-white/40 backdrop-blur-md px-6 py-3 flex justify-end flex-shrink-0">
          <button
            onClick={onClose}
            className="rounded-xl border border-gray-200/80 bg-white/70 backdrop-blur-md px-5 py-2 text-xs font-semibold text-gray-700 shadow-2xs hover:bg-red-50 hover:text-red-700 hover:border-red-200 focus:outline-none focus:ring-2 focus:ring-red-500/20 transition-all"
          >
            Close Dialog
          </button>
        </div>
      </div>
    </div>
  );
}
