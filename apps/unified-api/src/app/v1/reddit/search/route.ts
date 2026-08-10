import { authenticateApiKey } from '@/lib/api/auth-key';
import { checkQuota, chargeCredits, CREDITS_PER_ITEM } from '@/lib/api/billing';
import { errorResponse } from '@/lib/api/response';
import { searchReddit } from '@/lib/upstreams/reddit-client';
import { UpstreamError } from '@/lib/upstreams/types';

/**
 * GET /v1/reddit/search — search Reddit posts by keyword.
 *
 * Auth: Bearer API key.
 * Query: q (required), subreddit?, limit?
 * Billing: 36 credits per returned post.
 */
export async function GET(request: Request) {
  const startedAt = Date.now();
  try {
    const auth = await authenticateApiKey(request.headers.get('authorization'));
    const { searchParams } = new URL(request.url);

    const q = searchParams.get('q') ?? '';
    if (!q) {
      throw new UpstreamError('q parameter is required', 400, 'invalid-params');
    }

    const subreddit = searchParams.get('subreddit') ?? undefined;
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? Math.min(Number(limitParam), 100) : 25;
    if (!Number.isFinite(limit) || limit < 1) {
      throw new UpstreamError('limit must be a positive integer', 400, 'invalid-params');
    }

    // Pre-check quota with the requested limit
    await checkQuota(auth.userId, limit * CREDITS_PER_ITEM.reddit_post);

    const result = await searchReddit(q, { subreddit, limit });
    const latencyMs = Date.now() - startedAt;
    const credits = result.posts.length * CREDITS_PER_ITEM.reddit_post;

    await chargeCredits({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      source: 'reddit',
      endpoint: 'GET /v1/reddit/search',
      credits,
      statusCode: 200,
      latencyMs,
    });

    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
