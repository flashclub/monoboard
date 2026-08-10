import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { DEMO_USER_EMAIL } from '@/lib/demo-data';

/**
 * Dashboard shell for the static-pages-first iteration.
 *
 * The template's original layout called `auth()` and rendered a signOut form,
 * which requires OAuth secrets to be configured. For this iteration we only
 * ship static demo content, so the shell is rendered anonymously with a
 * hardcoded demo plan chip. Real session / plan / sign-out come back in a
 * later spec. Nav labels come from the `dashboard.nav` namespace.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations('dashboard.nav');

  return (
    <div className="min-h-screen">
      <header className="border-b border-neutral-200 dark:border-neutral-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/" className="font-semibold text-neutral-900 hover:underline dark:text-neutral-100">
              {t('brand')}
            </Link>
            <span className="text-neutral-300 dark:text-neutral-700">/</span>
            <Link href="/dashboard" className="text-neutral-700 hover:underline dark:text-neutral-300">
              {t('dashboard')}
            </Link>
            <Link href="/docs" className="text-neutral-700 hover:underline dark:text-neutral-300">
              {t('docs')}
            </Link>
            <Link href="/pricing" className="text-neutral-700 hover:underline dark:text-neutral-300">
              {t('pricing')}
            </Link>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
              {t('planChip')}
            </span>
            <span className="text-neutral-500 dark:text-neutral-400">{DEMO_USER_EMAIL}</span>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}
