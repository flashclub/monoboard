import { authenticateApiKey } from '@/lib/api/auth-key';
import { checkQuota, chargeCredits, CREDITS_PER_ITEM } from '@/lib/api/billing';
import { errorResponse } from '@/lib/api/response';
import { getXTweet } from '@/lib/upstreams/x-client';

/**
 * GET /v1/x/tweets/:id — get a single tweet by ID.
 *
 * Auth: Bearer API key.
 * Billing: 12 credits (flat).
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
      return Response.json({ error: { code: 'invalid_params', message: 'id is required' } }, { status: 400 });
    }

    await checkQuota(auth.userId, CREDITS_PER_ITEM.x);

    const tweet = await getXTweet(id);
    const latencyMs = Date.now() - startedAt;

    await chargeCredits({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      source: 'x',
      endpoint: `GET /v1/x/tweets/${id}`,
      credits: CREDITS_PER_ITEM.x,
      statusCode: 200,
      latencyMs,
    });

    return Response.json(tweet);
  } catch (error) {
    return errorResponse(error);
  }
}
