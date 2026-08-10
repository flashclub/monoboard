import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

import { LiveDemo } from '@/components/live-demo';

/**
 * Marketing landing page (static).
 * The LiveDemo in the hero is client-side but still static — it renders canned
 * sample results, no network call. See components/live-demo.tsx.
 */
export default function LandingPage() {
  const t = useTranslations('landing');

  return (
    <main>
      {/* Hero — fills the first viewport minus the 56px sticky header. */}
      <section className="flex min-h-[calc(100vh-3.5rem)] items-center bg-neutral-950 text-white">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          {/* Left: copy + CTAs */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-neutral-200">
              <SparkIcon className="h-3.5 w-3.5" />
              {t('hero.badge')}
            </div>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              {t('hero.title')}
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-neutral-400">
              {t('hero.subtitle')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex h-10 items-center justify-center rounded-md bg-white px-5 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200"
              >
                {t('hero.ctaPrimary')}
              </Link>
              <Link
                href="/pricing"
                className="inline-flex h-10 items-center justify-center rounded-md border border-white/20 px-5 text-sm font-medium text-white transition hover:bg-white/10"
              >
                {t('hero.ctaSecondary')}
              </Link>
            </div>
            <p className="mt-4 text-xs text-neutral-600">{t('hero.priceHint')}</p>
          </div>

          {/* Right: live try-it demo */}
          <div className="lg:pl-4">
            <LiveDemo />
          </div>
        </div>
      </section>

      {/* Data source cards */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="text-2xl font-semibold tracking-tight">{t('dataSources.title')}</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          {t('dataSources.subtitle')}
        </p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <SourceCard
            badge={<span className="text-xs font-medium text-neutral-950">X</span>}
            badgeClass="bg-white text-neutral-950"
            accent="bg-neutral-950"
            title={t('dataSources.xTitle')}
            endpoints={t('dataSources.endpointsLabel')}
            items={t.raw('dataSources.xItems') as string[]}
          />
          <SourceCard
            badge={<span className="text-xs font-medium text-white">r/</span>}
            badgeClass="bg-[#FF4500] text-white"
            accent="bg-[#FF4500]"
            title={t('dataSources.redditTitle')}
            endpoints={t('dataSources.endpointsLabel')}
            items={t.raw('dataSources.redditItems') as string[]}
          />
        </div>
      </section>

      {/* Value props */}
      <section className="border-y border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto max-w-7xl px-6 py-16">
          <h2 className="text-2xl font-semibold tracking-tight">{t('valueProps.title')}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <ValueProp
              title={t('valueProps.title1')}
              description={t('valueProps.desc1')}
            />
            <ValueProp
              title={t('valueProps.title2')}
              description={t('valueProps.desc2')}
            />
            <ValueProp
              title={t('valueProps.title3')}
              description={t('valueProps.desc3')}
            />
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-7xl px-6 py-16 text-center">
        <h2 className="text-2xl font-semibold tracking-tight">{t('bottomCta.title')}</h2>
        <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
          {t('bottomCta.subtitle')}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md bg-neutral-900 px-5 text-sm font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            {t('bottomCta.ctaPrimary')}
          </Link>
          <Link
            href="/pricing"
            className="inline-flex h-10 items-center justify-center rounded-md border border-neutral-300 px-5 text-sm font-medium transition hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            {t('bottomCta.ctaSecondary')}
          </Link>
        </div>
      </section>
    </main>
  );
}

function SourceCard({
  badge,
  badgeClass,
  accent,
  title,
  endpoints,
  items,
}: {
  badge: React.ReactNode;
  badgeClass: string;
  accent: string;
  title: string;
  endpoints: string;
  items: string[];
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className={`h-1.5 w-full ${accent}`} />
      <div className="p-6">
        <div className="flex items-center justify-between">
          <span
            className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${badgeClass} ring-1 ring-inset ring-black/5`}
          >
            {badge}
          </span>
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{endpoints}</span>
        </div>
        <h3 className="mt-4 text-lg font-semibold text-neutral-950 dark:text-neutral-100">{title}</h3>
        <ul className="mt-3 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ValueProp({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h3 className="text-base font-semibold text-neutral-950 dark:text-neutral-100">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{description}</p>
    </div>
  );
}

/* Inline SVG icons — no icon library dependency (template ships none). */

function SparkIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" />
    </svg>
  );
}

function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 5l7 7-7 7" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}
