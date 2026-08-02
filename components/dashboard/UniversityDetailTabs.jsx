/**
 * components/dashboard/UniversityDetailTabs.jsx
 *
 * Client Component: Sticky tab bar for the university detail page.
 *
 * Key design decision: tabs scroll to pre-rendered section anchors rather than
 * toggling React state. All sections stay in the DOM at all times, which:
 *   1. Eliminates the Beykent "Exams & Scores" glitch (no unmount/remount of
 *      large HTML tables on tab switch).
 *   2. Allows IntersectionObserver to highlight the active tab as user scrolls.
 *   3. Makes the browser's find-in-page (Ctrl+F) work across all sections.
 */

'use client';

import { useEffect, useRef, useState } from 'react';

const TABS = [
  { id: 'section-policies', label: 'Key Policies', icon: '💳' },
  { id: 'section-dates', label: 'Important Dates', icon: '📅' },
  { id: 'section-exams', label: 'Exams & Scores', icon: '✍️' },
  { id: 'section-documents', label: 'Documents & Fees', icon: '📜' },
  { id: 'section-additional', label: 'Additional Info', icon: '💡' },
];

/**
 * @param {Object} props
 * @param {string[]} props.availableSections - section IDs that actually have content
 */
export function UniversityDetailTabs({ availableSections = [] }) {
  const visibleTabs = TABS.filter((t) => availableSections.includes(t.id));
  const [activeId, setActiveId] = useState(visibleTabs[0]?.id ?? null);
  const scrollingRef = useRef(false);
  const scrollTimerRef = useRef(null);

  // Use IntersectionObserver to update active tab as user scrolls
  useEffect(() => {
    if (visibleTabs.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Skip updates triggered by our own programmatic scroll
        if (scrollingRef.current) return;

        // Find the topmost section that's currently intersecting
        const intersecting = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (intersecting.length > 0) {
          setActiveId(intersecting[0].target.id);
        }
      },
      {
        rootMargin: '-80px 0px -60% 0px', // trigger when section is near the top
        threshold: 0,
      }
    );

    visibleTabs.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [visibleTabs.map((t) => t.id).join(',')]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTabClick = (id) => {
    setActiveId(id);
    const el = document.getElementById(id);
    if (!el) return;

    // Mark as programmatic scroll so IntersectionObserver doesn't fight us
    scrollingRef.current = true;
    clearTimeout(scrollTimerRef.current);

    el.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Allow observer to resume after scroll settles (~700 ms)
    scrollTimerRef.current = setTimeout(() => {
      scrollingRef.current = false;
    }, 700);
  };

  if (visibleTabs.length === 0) return null;

  return (
    <div
      role="tablist"
      aria-label="University information sections"
      className="sticky top-[57px] z-20 flex overflow-x-auto border-b border-slate-200/60 bg-white/80 backdrop-blur-xl px-4 sm:px-8 pt-2 gap-1 scrollbar-none flex-shrink-0 shadow-sm"
    >
      {visibleTabs.map((tab) => (
        <button
          key={tab.id}
          id={`tab-btn-${tab.id}`}
          role="tab"
          aria-selected={activeId === tab.id}
          aria-controls={tab.id}
          onClick={() => handleTabClick(tab.id)}
          className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-extrabold rounded-t-xl transition-all duration-150 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 ${
            activeId === tab.id
              ? 'border-b-2 border-rose-600 text-rose-700 bg-white shadow-sm'
              : 'text-slate-500 hover:text-slate-800 hover:bg-white/60'
          }`}
        >
          <span aria-hidden="true">{tab.icon}</span>
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}
