import Link from 'next/link';
import { auth } from '@/lib/auth';
import { PLANS, isProPlan } from '@/lib/plans';
import { CheckoutButton } from '@/components/checkout-button';

export default async function BillingPage() {
  const session = await auth();
  const currentPlan = (session?.user as { plan?: string } | undefined)?.plan ?? 'free';
  const isPro = isProPlan(currentPlan);

  return (
    <div>
      <h1 className="text-2xl font-bold">Billing</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Current plan: <strong>{currentPlan}</strong>
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-6">
          <h2 className="text-xl font-semibold">{PLANS.free.name}</h2>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">{PLANS.free.priceLabel}</p>
          {isPro ? (
            <p className="mt-4 text-sm text-neutral-500">Your current plan is Pro.</p>
          ) : (
            <p className="mt-4 text-sm text-neutral-500">You are on this plan.</p>
          )}
        </div>
        <div className="rounded-lg border border-neutral-900 p-6 dark:border-neutral-100">
          <h2 className="text-xl font-semibold">{PLANS.pro.name}</h2>
          <p className="mt-1 text-neutral-600 dark:text-neutral-400">{PLANS.pro.priceLabel}</p>
          {isPro ? (
            <p className="mt-4 text-sm text-neutral-500">
              You are on Pro. Manage your subscription in the Stripe dashboard.
            </p>
          ) : (
            <CheckoutButton />
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-neutral-500">
        <Link href="/dashboard" className="hover:underline">Back to dashboard</Link>
      </p>
    </div>
  );
}
