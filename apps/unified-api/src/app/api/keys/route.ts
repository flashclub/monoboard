import { auth } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generateApiKey } from '@/lib/api/auth-key';

/**
 * API Key management (requires session login, NOT API key auth).
 *
 * GET  /api/keys     — list current user's active keys (masked, no raw key)
 * POST /api/keys     — create a new key, returns raw key ONCE
 */

/** Require an authenticated session. Returns the user id or 401. */
async function requireUserId(): Promise<string | null> {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  return userId ?? null;
}

export async function GET() {
  const userId = await requireUserId();
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = await getDb();
  const keys = await db.apiKey.findMany({
    where: { userId, revokedAt: null },
    select: {
      id: true,
      name: true,
      prefix: true,
      last4: true,
      totalRequests: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return Response.json({ keys });
}

export async function POST(request: Request) {
  const userId = await requireUserId();
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let name = 'Default';
  try {
    const body = await request.json();
    if (typeof body?.name === 'string' && body.name.trim()) {
      name = body.name.trim().slice(0, 50);
    }
  } catch {
    // empty body is fine — use default name
  }

  const generated = generateApiKey();
  const db = await getDb();

  const apiKey = await db.apiKey.create({
    data: {
      userId,
      name,
      hash: generated.hash,
      prefix: generated.prefix,
      last4: generated.last4,
    },
    select: { id: true, name: true, createdAt: true },
  });

  // Return the raw key ONCE — caller must save it; it's never retrievable again.
  return Response.json(
    {
      id: apiKey.id,
      name: apiKey.name,
      key: generated.rawKey,
      createdAt: apiKey.createdAt,
    },
    { status: 201 },
  );
}
