import type { ReactNode } from 'react';

/**
 * Presentational helpers shared by /pricing and /payment. Extracted so the two
 * pages render identical badges, FAQ entries, icons, and credit formulas
 * without duplicating markup. Pure functions of their props — no data fetches.
 */

export function CreditFormula({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-neutral-950 bg-neutral-950 px-4 py-3">
      <p className="text-xs text-neutral-300">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

export function SourceBadge({ source }: { source: 'X' | 'Reddit' }) {
  if (source === 'X') {
    return (
      <span className="inline-flex items-center rounded bg-neutral-950 px-1.5 py-0.5 text-xs font-medium text-white">
        X
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded bg-[#FF4500] px-1.5 py-0.5 text-xs font-medium text-white">
      r/
    </span>
  );
}

export function Faq({ q, a }: { q: string; a: ReactNode }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-sm font-medium text-neutral-900 dark:text-neutral-100">{q}</p>
      <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{a}</p>
    </div>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}
