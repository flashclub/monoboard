import { authenticateApiKey } from '@/lib/api/auth-key';
import { checkQuota, chargeCredits, CREDITS_PER_ITEM } from '@/lib/api/billing';
import { errorResponse } from '@/lib/api/response';
import { getComments } from '@/lib/upstreams/reddit-client';
import { UpstreamError } from '@/lib/upstreams/types';

/**
 * GET /v1/reddit/posts/:id/comments — get comments for a Reddit post.
 *
 * Auth: Bearer API key.
 * Query: limit?
 * Billing: 36 credits per returned comment.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const startedAt = Date.now();
  try {
    const auth = await authenticateApiKey(request.headers.get('authorization'));
    const { id } = await params;

    if (!id) {
      throw new UpstreamError('post id is required', 400, 'invalid-params');
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? Math.min(Number(limitParam), 100) : 25;
    if (!Number.isFinite(limit) || limit < 1) {
      throw new UpstreamError('limit must be a positive integer', 400, 'invalid-params');
    }

    await checkQuota(auth.userId, limit * CREDITS_PER_ITEM.reddit_comment);

    const result = await getComments(id, { limit });
    const latencyMs = Date.now() - startedAt;
    const credits = result.comments.length * CREDITS_PER_ITEM.reddit_comment;

    await chargeCredits({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      source: 'reddit',
      endpoint: `GET /v1/reddit/posts/${id}/comments`,
      credits,
      statusCode: 200,
      latencyMs,
    });

    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
