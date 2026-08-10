import { authenticateApiKey } from '@/lib/api/auth-key';
import { checkQuota, chargeCredits, CREDITS_PER_ITEM } from '@/lib/api/billing';
import { errorResponse } from '@/lib/api/response';
import { listPosts } from '@/lib/upstreams/reddit-client';
import { UpstreamError } from '@/lib/upstreams/types';

/**
 * GET /v1/reddit/subreddits/:name/posts — list posts from a subreddit.
 *
 * Auth: Bearer API key.
 * Query: sort?, time?, limit?
 * Billing: 36 credits per returned post.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const startedAt = Date.now();
  try {
    const auth = await authenticateApiKey(request.headers.get('authorization'));
    const { name } = await params;

    if (!name) {
      throw new UpstreamError('subreddit name is required', 400, 'invalid-params');
    }

    const { searchParams } = new URL(request.url);
    const sort = searchParams.get('sort') ?? undefined;
    const time = searchParams.get('time') ?? undefined;
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? Math.min(Number(limitParam), 100) : 25;
    if (!Number.isFinite(limit) || limit < 1) {
      throw new UpstreamError('limit must be a positive integer', 400, 'invalid-params');
    }

    await checkQuota(auth.userId, limit * CREDITS_PER_ITEM.reddit_post);

    const result = await listPosts(name, { sort, time, limit });
    const latencyMs = Date.now() - startedAt;
    const credits = result.posts.length * CREDITS_PER_ITEM.reddit_post;

    await chargeCredits({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      source: 'reddit',
      endpoint: `GET /v1/reddit/subreddits/${name}/posts`,
      credits,
      statusCode: 200,
      latencyMs,
    });

    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
