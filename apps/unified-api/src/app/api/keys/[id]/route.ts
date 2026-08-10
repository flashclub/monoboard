import { auth } from '@/lib/auth';
import { getDb } from '@/lib/db';

/**
 * DELETE /api/keys/:id — revoke an API key (soft delete: sets revokedAt).
 * Requires session login; the key must belong to the authenticated user.
 */

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const db = await getDb();

  // Verify ownership before revoking
  const apiKey = await db.apiKey.findUnique({
    where: { id },
    select: { userId: true, revokedAt: true },
  });

  if (!apiKey || apiKey.userId !== userId) {
    return Response.json({ error: 'Key not found' }, { status: 404 });
  }

  if (apiKey.revokedAt) {
    return Response.json({ error: 'Key already revoked' }, { status: 409 });
  }

  await db.apiKey.update({
    where: { id },
    data: { revokedAt: new Date() },
  });

  return Response.json({ success: true });
}
