import { getLocale, getTranslations } from 'next-intl/server';
import { signIn } from '@/lib/auth';

export default async function LoginPage() {
  const t = await getTranslations('login');
  const locale = await getLocale();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{t('subtitle')}</p>
      </div>
      <div className="space-y-3">
        <form
          action={async () => {
            'use server';
            await signIn('github', { redirectTo: `/${locale}/dashboard` });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-black"
          >
            {t('github')}
          </button>
        </form>
        <form
          action={async () => {
            'use server';
            await signIn('google', { redirectTo: `/${locale}/dashboard` });
          }}
        >
          <button
            type="submit"
            className="w-full rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            {t('google')}
          </button>
        </form>
      </div>
    </div>
  );
}
