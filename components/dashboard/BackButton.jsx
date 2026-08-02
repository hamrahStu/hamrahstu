/**
 * components/dashboard/BackButton.jsx
 *
 * Tiny Client Component: a "← Back to Dashboard" button that uses
 * router.back() so the user's previous filter/pagination state is restored.
 *
 * Falls back to href="/dashboard" if there's no history entry (e.g., the
 * user landed directly on the university page via a bookmarked URL).
 */

'use client';

import { useRouter } from 'next/navigation';

export function BackButton() {
  const router = useRouter();

  const handleBack = () => {
    // If there's history to go back to, use it (preserves filters)
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <button
      onClick={handleBack}
      aria-label="Go back to dashboard"
      className="inline-flex items-center gap-2 text-white/80 hover:text-white text-sm font-semibold transition-colors group focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-lg px-1 py-0.5"
    >
      <svg
        aria-hidden="true"
        className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
      </svg>
      Back to Dashboard
    </button>
  );
}
