import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { CreditPack } from '@/lib/demo-data';
import { CREDIT_PACKS } from '@/lib/demo-data';
import { CreditFormula } from '@/components/pricing-helpers';

/**
 * Payment page — the pure conversion endpoint.
 *
 * Two ways to pay, shown together in one grid so users compare by price:
 *   - Prepaid credit packs ($10 / $20 / $50 / $100, never expire)
 *   - Monthly subscriptions ($29/mo Pro, $99/mo Scale)
 *
 * Every option renders the same 4-row shape (price / quantity / bonus / total)
 * so the cards line up across the 3-column grid. The SEO/explainer content
 * (unit rates, credit-cost table, FAQ) lives on /pricing.
 *
 * CTAs link to /login only — no Stripe checkout in this iteration. When
 * multi-product checkout lands, swap the <Link> for a <CheckoutButton> with
 * the selected option id; the page layout won't need to change.
 *
 * Pack data (price, credit amounts, bonuses) comes from demo-data.ts
 * CREDIT_PACKS; only the surrounding copy (titles, card labels, button text)
 * is sourced from the `payment` namespace in messages/*.json.
 */

/** Monthly Pro plan rendered in the same CreditPack shape as prepaid packs so
 * it can sit in the same grid. period = '/mo' marks it as a subscription;
 * baseCredits/totalCredits carry the monthly credit allowance, bonusCredits is
 * — (no bonus on a recurring plan). */
const PRO_MONTHLY: CreditPack & { period: string } = {
  price: '$29',
  period: '/月',
  baseCredits: '3,600,000 credits',
  bonusCredits: '—',
  totalCredits: '3,600,000 credits / 月',
  bonus: 'Pro',
};

const SCALE_MONTHLY: CreditPack & { period: string } = {
  price: '$99',
  period: '/月',
  baseCredits: '18,000,000 credits',
  bonusCredits: '—',
  totalCredits: '18,000,000 credits / 月',
  bonus: 'Scale',
  highlighted: true,
};

/** Purchase options in a fixed display order (not a pure price sort): the two
 * monthly plans are interleaved with prepaid packs as
 *   $10, $20, $29/mo (Pro), $50, $100, $99/mo (Scale)
 * The order is authored explicitly below so it renders exactly as intended. */
const packByPrice = (price: string) =>
  CREDIT_PACKS.find((p) => p.price === price)!;
const PURCHASE_OPTIONS: (CreditPack & { period: string })[] = [
  { ...packByPrice('$10'), period: '' },
  { ...packByPrice('$20'), period: '' },
  PRO_MONTHLY,
  { ...packByPrice('$50'), period: '' },
  { ...packByPrice('$100'), period: '' },
  SCALE_MONTHLY,
];

export default function PaymentPage() {
  const t = useTranslations('payment');

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950">
      {/* Hero */}
      <section className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 px-3 py-1 text-xs text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
            {t('header.badge')}
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-tight">{t('header.title')}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-600 dark:text-neutral-400">
            {t('header.subtitle')}
          </p>
          <div className="mx-auto mt-6 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            <CreditFormula label={t('header.formulaLabel1')} value={t('header.formulaValue1')} />
            <CreditFormula label={t('header.formulaLabel2')} value={t('header.formulaValue2')} />
            <CreditFormula label={t('header.formulaLabel3')} value={t('header.formulaValue3')} />
          </div>
          <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
            {t('header.bonusNote')}{' '}
            <Link href="/pricing" className="font-medium text-neutral-900 underline underline-offset-2 dark:text-neutral-100">
              {t('header.bonusNoteLink')}
            </Link>
            。
          </p>
        </div>
      </section>

      {/* §购买 — 充值 + 月费混排 */}
      <section id="buy" className="mx-auto max-w-7xl scroll-mt-4 px-6 py-14">
        <div className="text-center">
          <h2 className="text-2xl font-semibold tracking-tight">{t('buy.title')}</h2>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            {t('buy.subtitle')}
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PURCHASE_OPTIONS.map((pack) => (
            <div
              key={pack.price + pack.period}
              className={
                pack.highlighted
                  ? 'relative flex flex-col rounded-xl border-2 border-neutral-900 bg-white p-5 shadow-md dark:border-white dark:bg-neutral-900'
                  : 'relative flex flex-col rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900'
              }
            >
              {pack.bonus ? (
                <span className="absolute -top-2.5 right-4 rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {pack.bonus}
                </span>
              ) : null}
              {/* 1. 价格 */}
              <p className="text-3xl font-bold tracking-tight text-neutral-950 dark:text-neutral-100">
                {pack.price}
                {pack.period ? <span className="ml-1 text-base font-normal text-neutral-500">{pack.period}</span> : null}
              </p>
              {/* 2/3/4. quantity / bonus / total — 卡片逐行对齐 */}
              <dl className="mt-4 space-y-2 border-t border-neutral-100 pt-4 text-sm dark:border-neutral-800">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-neutral-500 dark:text-neutral-400">{t('buy.cardLabels.amount')}</dt>
                  <dd className="font-medium text-neutral-800 dark:text-neutral-200">{pack.baseCredits}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-neutral-500 dark:text-neutral-400">{t('buy.cardLabels.bonus')}</dt>
                  <dd className="font-medium text-emerald-600 dark:text-emerald-400">{pack.bonusCredits}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-dashed border-neutral-200 pt-2 dark:border-neutral-700">
                  <dt className="text-neutral-500 dark:text-neutral-400">{t('buy.cardLabels.total')}</dt>
                  <dd className="font-semibold text-neutral-950 dark:text-neutral-100">{pack.totalCredits}</dd>
                </div>
              </dl>
              <Link
                href="/login"
                className={
                  pack.highlighted
                    ? 'mt-4 inline-flex h-9 items-center justify-center rounded-md bg-neutral-900 px-3 text-sm font-medium text-white transition hover:bg-neutral-700 dark:bg-white dark:text-neutral-950'
                    : 'mt-4 inline-flex h-9 items-center justify-center rounded-md border border-neutral-300 px-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
                }
              >
                {t('buy.purchase')}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
