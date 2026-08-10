import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { auth } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { ApiKeysSection } from './api-keys-section';
import { DEMO_USER_EMAIL } from '@/lib/demo-data';

/**
 * Dashboard — live data from D1.
 *
 * Server component: reads the authenticated user's usage quota and recent
 * call logs directly from D1 via Prisma. The API Keys section is a client
 * component (needs interactivity for create/revoke/copy).
 *
 * If the user is not logged in or D1 is unavailable, falls back to zeros.
 */
export default async function DashboardPage() {
  const t = useTranslations('dashboard');

  // Fetch real usage + logs from D1 (graceful fallback if unauthenticated or
  // D1 unavailable in Node dev mode).
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  // In pure `next dev` (Node), getCloudflareContext is unavailable. Skip DB
  // queries entirely — the dashboard shows zeros until deployed or run via
  // `dev:edge` (opennextjs-cloudflare preview).
  const dbAvailable = !!process.env.AUTH_SECRET;

  let creditsUsed = 0;
  let creditsLimit = 60000;
  let plan = 'free';
  let recentLogs: Array<{ createdAt: Date; endpoint: string; statusCode: number; latencyMs: number }> = [];
  let userEmail = session?.user?.email ?? DEMO_USER_EMAIL;

  const PLAN_LIMITS: Record<string, number> = { free: 60000, pro: 3_600_000, scale: 18_000_000 };

  if (dbAvailable && userId && !userId.startsWith('fallback-')) {
    try {
      const db = await getDb();
      const period = new Date().toISOString().slice(0, 7);

      const user = await db.user.findUnique({
        where: { id: userId },
        select: { plan: true, creditsUsed: true, period: true },
      });
      if (user) {
        plan = user.plan;
        // Lazy monthly reset display: if period rolled over, show 0
        creditsUsed = user.period === period ? user.creditsUsed : 0;
        creditsLimit = PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
      }

      recentLogs = await db.usageRecord.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: { createdAt: true, endpoint: true, statusCode: true, latencyMs: true },
      });
    } catch {
      // D1 not configured — show zeros
    }
  }

  const usagePercent = creditsLimit > 0 ? Math.min(100, Math.round((creditsUsed / creditsLimit) * 100)) : 0;
  const remaining = Math.max(0, creditsLimit - creditsUsed);

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('welcome.greeting')}</h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          {t('welcome.subtitle', { email: userEmail, plan: t('welcome.planChip') })}
        </p>
      </div>

      {/* API Keys — client component with create/revoke/copy */}
      <ApiKeysSection />

      {/* Usage — live from D1 */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-base font-semibold text-neutral-950 dark:text-neutral-100">{t('usage.title')}</h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{t('usage.subtitle')}</p>
          </div>
          <Link
            href="/payment"
            className="inline-flex h-8 items-center justify-center rounded-md border border-neutral-900 bg-neutral-900 px-3 text-xs font-medium text-white transition hover:bg-neutral-700 dark:border-white dark:bg-white dark:text-neutral-950"
          >
            {t('usage.action')}
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <UsageStat label={t('usage.usedThisMonth')} value={creditsUsed.toLocaleString()} />
          <UsageStat label={t('usage.includedInPlan')} value={creditsLimit.toLocaleString()} />
          <UsageStat label={t('usage.remaining')} value={remaining.toLocaleString()} />
        </div>
        <div className="mt-4 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
            <span>{t('usage.progressLabel')}</span>
            <span className="tabular-nums">{usagePercent}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-neutral-900 dark:bg-neutral-100"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Recent logs — live from D1 */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="text-base font-semibold text-neutral-950 dark:text-neutral-100">{t('logs.title')}</h2>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{t('logs.subtitle')}</p>
          </div>
        </div>
        <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
              <tr>
                {(t.raw('logs.columns') as string[]).map((col, i) => (
                  <th key={i} className={`px-4 py-2.5 font-medium ${i === (t.raw('logs.columns') as string[]).length - 1 ? 'text-right' : ''}`}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 bg-white dark:divide-neutral-800 dark:bg-neutral-900">
              {recentLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-neutral-400">{t('logs.empty')}</td>
                </tr>
              ) : (
                recentLogs.map((log, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3 font-mono text-xs text-neutral-500 dark:text-neutral-400">
                      {log.createdAt.toISOString().replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="px-4 py-3 font-mono text-neutral-800 dark:text-neutral-200">{log.endpoint}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={log.statusCode} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-neutral-600 dark:text-neutral-400">{log.latencyMs} {t('logs.latencyUnit')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function UsageStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-xs text-neutral-500 dark:text-neutral-400">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-neutral-950 dark:text-neutral-100">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: number }) {
  const tone =
    status >= 200 && status < 300
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
      : status === 429
        ? 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
        : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-400';
  return (
    <span className={`inline-flex h-6 items-center justify-center rounded px-1.5 font-mono text-xs font-medium ${tone}`}>
      {status}
    </span>
  );
}
