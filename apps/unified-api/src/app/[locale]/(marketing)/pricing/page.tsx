import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { CreditFormula, Faq, SourceBadge } from '@/components/pricing-helpers';

/**
 * Pricing page — the SEO + billing-explainer hub.
 *
 * Owns the substantive, indexable content: per-result unit rates, the
 * credit-cost table, a worked example, and FAQ. Purchasing (prepaid packs +
 * monthly subscriptions) lives on /payment, reached via the CTA at the bottom.
 *
 * CTAs link to /payment (purchase) or /login (direct sign-up); neither
 * triggers Stripe checkout in this iteration.
 *
 * All copy is sourced from the `pricing` namespace in messages/*.json; the
 * unit-rate cards, credit-cost rows, worked-example rows and FAQ items are
 * array messages read via t.raw().
 */
export default function PricingPage() {
  const t = useTranslations('pricing');

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950">
      {/* Header */}
      <section className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto max-w-7xl px-6 py-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
            {t('header.badge')}
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-tight">{t('header.title')}</h1>
          <p className="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            {t('header.subtitle')}
          </p>
          <Link
            href="/payment"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-md bg-neutral-900 px-6 text-sm font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-950"
          >
            {t('header.ctaButton')}
          </Link>
          <div className="mx-auto mt-7 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            <CreditFormula label={t('header.formulaLabel1')} value={t('header.formulaValue1')} />
            <CreditFormula label={t('header.formulaLabel2')} value={t('header.formulaValue2')} />
            <CreditFormula label={t('header.formulaLabel3')} value={t('header.formulaValue3')} />
          </div>
          <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
            {t('header.bonusNote')}
          </p>
        </div>
      </section>

      {/* 单价表 */}
      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight">{t('rates.title')}</h2>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            {t('rates.subtitle')}
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {(t.raw('rates.cards') as Array<{
            source: 'X' | 'Reddit';
            label: string;
            pricePerK: string;
            creditsPerItem: string;
            note: string;
          }>).map((rate) => (
            <div
              key={rate.label}
              className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex items-center justify-between">
                <SourceBadge source={rate.source === 'X' ? 'X' : 'Reddit'} />
                <span className="text-xs text-neutral-500 dark:text-neutral-400">{rate.creditsPerItem}</span>
              </div>
              <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">{rate.label}</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-neutral-950 dark:text-neutral-100">
                {rate.pricePerK.split(' ')[0]}
                <span className="ml-1 text-sm font-normal text-neutral-500">{t('rates.perKLabel')}</span>
              </p>
              <p className="mt-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">{rate.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-center text-xs text-neutral-500 dark:text-neutral-400">
          {t('rates.marketRef')}
        </p>
      </section>

      {/* 计费说明 — credits 成本表 + 示例 */}
      <section className="border-y border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight">{t('costsTable.title')}</h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              {t('costsTable.subtitle')}
            </p>
          </div>
          <div className="mt-8 overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-950 dark:text-neutral-400">
                <tr>
                  <th className="px-4 py-2.5" aria-label="Source" />
                  {(t.raw('costsTable.headers') as string[]).map((header) => (
                    <th key={header} className="px-4 py-2.5 font-medium">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {(t.raw('costsTable.rows') as Array<{
                  source: 'X' | 'Reddit';
                  service: string;
                  credits: string;
                  unit: string;
                }>).map((row) => (
                  <tr key={row.service}>
                    <td className="px-4 py-2.5">
                      <SourceBadge source={row.source} />
                    </td>
                    <td className="px-4 py-2.5 font-medium text-neutral-900 dark:text-neutral-100">{row.service}</td>
                    <td className="px-4 py-2.5 text-neutral-700 dark:text-neutral-300">{row.credits}</td>
                    <td className="px-4 py-2.5 text-neutral-500 dark:text-neutral-400">{row.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Worked example — per-result billing examples */}
          <div className="mt-8 rounded-lg border border-dashed border-neutral-300 p-5 dark:border-neutral-700">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{t('example.title')}</h3>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{t('example.intro')}</p>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
              {(t.raw('example.examples') as string[]).map((ex, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-neutral-400 dark:bg-neutral-500" />
                  <span>{ex}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-neutral-200 pt-3 text-xs font-medium text-neutral-900 dark:border-neutral-700 dark:text-neutral-100">
              {t('example.rateNote')}
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-7xl px-6 py-14">
        <h2 className="text-center text-2xl font-semibold tracking-tight">{t('faqTitle')}</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {(t.raw('faq') as Array<{ q: string; a: string }>).map((item) => (
            <Faq key={item.q} q={item.q} a={item.a} />
          ))}
        </div>
      </section>

      {/* Bridge to /payment — purchase (prepaid packs + monthly plans) */}
      <section className="border-t border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <h2 className="text-xl font-semibold tracking-tight">{t('cta.title')}</h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              {t('cta.subtitle')}
            </p>
            <Link
              href="/payment"
              className="mt-5 inline-flex h-11 items-center justify-center rounded-md bg-neutral-900 px-6 text-sm font-semibold text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-950"
            >
              {t('cta.button')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
