import { getDb } from '@/lib/db';

/**
 * Credits billing engine for /v1/* API routes.
 *
 * Simplified model: User table carries `plan`, `creditsUsed`, and `period`.
 * No separate UsageQuota/StripeCustomer tables.
 *
 * Flow per request:
 *   1. checkQuota(userId, estimatedCredits) — before calling upstream, verify
 *      the user has enough allowance. Free tier: hard-stop on exhaustion (429).
 *      Pro/Scale: always allow.
 *   2. chargeCredits(...) — after upstream returns, increment User.creditsUsed
 *      + write UsageRecord + increment ApiKey.totalRequests in one transaction.
 *
 * Monthly reset: when `period` doesn't match the current month, creditsUsed is
 * zeroed and period updated (lazy, on next checkQuota/chargeCredits).
 */

/** Credits consumed per returned result, by data source. */
export const CREDITS_PER_ITEM = {
  x: 12,
  reddit_post: 36,
  reddit_comment: 36,
} as const;

/** Monthly included credit limits by plan. */
export const PLAN_CREDIT_LIMITS: Record<string, number> = {
  free: 60_000,
  pro: 3_600_000,
  scale: 18_000_000,
};

/** Billing error — carries HTTP status + code for the API layer. */
export class BillingError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code: string,
  ) {
    super(message);
  }
}

function currentPeriod(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}

/**
 * Check if the user can afford `credits` more usage before making an upstream
 * call. Also lazily resets the monthly counter if the period has rolled over.
 * Throws BillingError(429) if the free tier is exhausted.
 */
export async function checkQuota(userId: string, credits: number): Promise<{ plan: string }> {
  const db = await getDb();
  const period = currentPeriod();

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { plan: true, creditsUsed: true, period: true },
  });

  if (!user) {
    throw new BillingError('User not found', 401, 'unauthorized');
  }

  // Lazy monthly reset
  let creditsUsed = user.creditsUsed;
  if (user.period !== period) {
    creditsUsed = 0;
    await db.user.update({
      where: { id: userId },
      data: { creditsUsed: 0, period },
    });
  }

  const limit = PLAN_CREDIT_LIMITS[user.plan] ?? PLAN_CREDIT_LIMITS.free;

  // Free tier: hard-stop if exhausted
  if (user.plan === 'free' && creditsUsed + credits > limit) {
    throw new BillingError(
      'Free tier credit allowance exhausted. Upgrade to continue.',
      429,
      'quota_exceeded',
    );
  }

  // Pro/Scale: always allow
  return { plan: user.plan };
}

export interface ChargeParams {
  userId: string;
  apiKeyId: string;
  source: 'x' | 'reddit';
  endpoint: string;
  credits: number;
  statusCode: number;
  latencyMs: number;
}

/**
 * Record actual usage and deduct credits in a single transaction.
 * - Increments User.creditsUsed.
 * - Writes an immutable UsageRecord for analytics/dashboard.
 * - Increments ApiKey.totalRequests.
 *
 * Safe to call with credits=0 (e.g. upstream returned nothing) — still writes
 * a UsageRecord with 0 credits for observability.
 */
export async function chargeCredits(params: ChargeParams): Promise<void> {
  const db = await getDb();
  const period = currentPeriod();

  await db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: params.userId },
      select: { creditsUsed: true, period: true },
    });

    // Lazy monthly reset inside the transaction
    const shouldReset = !user || user.period !== period;
    const currentUsed = shouldReset ? 0 : (user?.creditsUsed ?? 0);

    await tx.user.update({
      where: { id: params.userId },
      data: {
        creditsUsed: currentUsed + params.credits,
        period,
      },
    });

    await tx.usageRecord.create({
      data: {
        userId: params.userId,
        apiKeyId: params.apiKeyId,
        endpoint: params.endpoint,
        source: params.source,
        statusCode: params.statusCode,
        latencyMs: params.latencyMs,
        credits: params.credits,
      },
    });

    await tx.apiKey.update({
      where: { id: params.apiKeyId },
      data: { totalRequests: { increment: 1 } },
    });
  });
}
