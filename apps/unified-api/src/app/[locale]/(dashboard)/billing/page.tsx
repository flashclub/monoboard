import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { auth } from '@/lib/auth';
import { PLANS, isProPlan } from '@/lib/plans';
import { CheckoutButton } from '@/components/checkout-button';

export default async function BillingPage() {
  const t = await getTranslations('billing');
  const session = await auth();
  const currentPlan = (session?.user as { plan?: string } | undefined)?.plan ?? 'free';
  const isPro = isProPlan(currentPlan);

  return (
    <div>
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        {t('currentPlanLabel')} <strong>{currentPlan}</strong>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-6">
          <h2 className="text-xl font-semibold">{PLANS.free.name}</h2>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">{PLANS.free.priceLabel}</p>
          {isPro ? (
            <p className="mt-4 text-sm text-neutral-500">{t('freeCard.currentIsPro')}</p>
          ) : (
            <p className="mt-4 text-sm text-neutral-500">{t('freeCard.currentOnPlan')}</p>
          )}
        </div>
        <div className="rounded-lg border border-neutral-900 p-6 dark:border-neutral-100">
          <h2 className="text-xl font-semibold">{PLANS.pro.name}</h2>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">{PLANS.pro.priceLabel}</p>
          {isPro ? (
            <p className="mt-4 text-sm text-neutral-500">{t('proCard.manageStripe')}</p>
          ) : (
            <CheckoutButton />
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-neutral-500">
        <Link href="/dashboard" className="hover:underline">{t('backToDashboard')}</Link>
      </p>
    </div>
  );
}
