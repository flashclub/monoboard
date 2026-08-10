'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing, type Locale } from '@/i18n/routing';
import { useTransition } from 'react';

/**
 * Compact language switcher for the header. Switches the active locale while
 * keeping the user on the same path (e.g. /en/pricing → /zh/pricing). Rendered
 * as a native <select> for accessibility and zero JS dependencies beyond
 * next-intl's navigation helpers.
 */
const LOCALE_LABELS: Record<Locale, string> = {
  en: 'EN',
  zh: '中文',
  ja: '日本語',
  de: 'DE',
  fr: 'FR',
};

export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function onChange(nextLocale: Locale) {
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale });
    });
  }

  return (
    <select
      value={locale}
      onChange={(e) => onChange(e.target.value as Locale)}
      disabled={isPending}
      aria-label="Language"
      className={`rounded-md border border-white/20 bg-transparent px-2 py-1 text-xs text-neutral-300 transition hover:border-white/40 hover:text-white focus:outline-none focus:ring-1 focus:ring-white/40 ${className ?? ''}`}
    >
      {routing.locales.map((l) => (
        <option key={l} value={l} className="bg-neutral-900 text-white">
          {LOCALE_LABELS[l]}
        </option>
      ))}
    </select>
  );
}
