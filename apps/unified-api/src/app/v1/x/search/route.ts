import { authenticateApiKey } from '@/lib/api/auth-key';
import { checkQuota, chargeCredits, CREDITS_PER_ITEM } from '@/lib/api/billing';
import { errorResponse } from '@/lib/api/response';
import { searchX, parseXSearchInput } from '@/lib/upstreams/x-client';
import { UpstreamError } from '@/lib/upstreams/types';

/**
 * POST /v1/x/search — search public X tweets.
 *
 * Auth: Bearer API key.
 * Body: { query (required), searchType?: 'Top'|'Latest'|'Media', cursor? }
 * Billing: 12 credits per returned tweet.
 */
export async function POST(request: Request) {
  const startedAt = Date.now();
  try {
    const auth = await authenticateApiKey(request.headers.get('authorization'));

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new UpstreamError('Invalid JSON body', 400, 'invalid-params');
    }

    const input = parseXSearchInput(body);

    // Pre-check quota with a conservative estimate (up to 20 results)
    await checkQuota(auth.userId, CREDITS_PER_ITEM.x * 20);

    const result = await searchX(input);
    const latencyMs = Date.now() - startedAt;
    const credits = result.tweets.length * CREDITS_PER_ITEM.x;

    await chargeCredits({
      userId: auth.userId,
      apiKeyId: auth.apiKeyId,
      source: 'x',
      endpoint: 'POST /v1/x/search',
      credits,
      statusCode: 200,
      latencyMs,
    });

    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
