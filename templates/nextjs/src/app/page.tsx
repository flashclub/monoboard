import Link from 'next/link';
import { PLANS } from '@/lib/plans';

export default function LandingPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">@@SAAS_TITLE@@</h1>
      <p className="mt-4 text-lg text-neutral-600 dark:text-neutral-400">
        A new SaaS product. Sign in to get started.
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          href="/login"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-black"
        >
          Sign in
        </Link>
        <Link
          href="/dashboard"
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          Go to dashboard
        </Link>
      </div>

      <section className="mt-16 grid gap-4 sm:grid-cols-2">
        {Object.values(PLANS).map((plan) => (
          <div key={plan.id} className="rounded-lg border p-6">
            <h2 className="text-xl font-semibold">{plan.name}</h2>
            <p className="mt-1 text-neutral-600 dark:text-neutral-400">{plan.priceLabel}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {plan.features.map((feature) => (
                <li key={feature}>• {feature}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
