import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { LanguageSwitcher } from '@/components/language-switcher';

/**
 * Marketing site header.
 *
 * Sticky top nav shared by the public pages (/, /pricing, /docs). The
 * dashboard has its own shell and does not use this header.
 *
 * Locale-aware: all links go through the i18n navigation (auto-prefixed with
 * the active locale), and labels come from the `header` messages namespace.
 * A compact language switcher sits at the end of the nav.
 */
export function SiteHeader() {
  const t = useTranslations('header');

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-neutral-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2 text-white" aria-label={t('brandAriaLabel')}>
          <LogoMark />
          <span className="text-sm font-semibold tracking-tight">{t('brand')}</span>
        </Link>

        <nav className="flex items-center gap-1">
          <Link
            href="/docs"
            className="rounded-md px-3 py-1.5 text-sm text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            {t('docs')}
          </Link>
          <Link
            href="/pricing"
            className="rounded-md px-3 py-1.5 text-sm text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            {t('pricing')}
          </Link>
          <Link
            href="/dashboard"
            className="ml-2 hidden rounded-md px-3 py-1.5 text-sm text-neutral-300 transition hover:bg-white/10 hover:text-white sm:inline-block"
          >
            {t('dashboard')}
          </Link>
          <Link
            href="/login"
            className="ml-1 inline-flex h-8 items-center justify-center rounded-md bg-white px-3 text-sm font-medium text-neutral-950 transition hover:bg-neutral-200"
          >
            {t('login')}
          </Link>
          <LanguageSwitcher className="ml-2" />
        </nav>
      </div>
    </header>
  );
}

/**
 * Inline SVG logo mark — a two-node "hub" glyph suggesting a unified API
 * joining two data sources. No icon library dependency.
 */
function LogoMark() {
  return (
    <svg
      className="h-6 w-6"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="12" r="2.5" />
      <circle cx="12" cy="6" r="2.5" fill="currentColor" stroke="none" />
      <path d="M8.2 10.8L10.4 7.6M15.8 10.8L13.6 7.6M8.2 13.2L13.6 16.4M15.8 13.2L10.4 16.4" opacity="0.5" />
    </svg>
  );
}
