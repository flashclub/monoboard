import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

/**
 * Marketing site footer.
 *
 * Multi-column link grid + a status/legal strip. Dark theme to match the
 * header and the landing hero. All links are locale-aware via the i18n
 * navigation helper, and labels come from the `footer` messages namespace.
 */
export function SiteFooter() {
  const t = useTranslations('footer');
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-neutral-950 text-neutral-400">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-8 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 text-white">
              <span className="text-base font-semibold tracking-tight">{t('brand')}</span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-5">{t('tagline')}</p>
          </div>

          {/* Product column */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {t('columns.product.title')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/" className="transition hover:text-white">{t('columns.product.overview')}</Link></li>
              <li><Link href="/docs" className="transition hover:text-white">{t('columns.product.docs')}</Link></li>
              <li><Link href="/pricing" className="transition hover:text-white">{t('columns.product.pricing')}</Link></li>
              <li><Link href="/dashboard" className="transition hover:text-white">{t('columns.product.dashboard')}</Link></li>
            </ul>
          </div>

          {/* Sources column */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {t('columns.sources.title')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/docs#x" className="transition hover:text-white">{t('columns.sources.x')}</Link></li>
              <li><Link href="/docs#reddit" className="transition hover:text-white">{t('columns.sources.reddit')}</Link></li>
            </ul>
          </div>

          {/* Resources column */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              {t('columns.resources.title')}
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/docs#auth" className="transition hover:text-white">{t('columns.resources.auth')}</Link></li>
              <li><Link href="/docs#errors" className="transition hover:text-white">{t('columns.resources.errors')}</Link></li>
            </ul>
          </div>
        </div>

        {/* Status strip */}
        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span>{t('status')}</span>
          </div>
          <p className="text-neutral-500">{t('copyright', { year })}</p>
        </div>
      </div>
    </footer>
  );
}
