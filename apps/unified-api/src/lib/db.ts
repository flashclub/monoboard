import { cache } from 'react';
import { PrismaClient } from '@prisma/client';
import { PrismaD1 } from '@prisma/adapter-d1';
import { getCloudflareContext } from '@opennextjs/cloudflare';

/**
 * Per-request PrismaClient backed by the Cloudflare D1 binding.
 *
 * On Cloudflare Workers, a module-level global PrismaClient is unsafe
 * (stateless isolates; long-lived clients cause "memory access out of bounds").
 * React's cache() gives us one client per request, recreated across requests.
 *
 * In `next dev` (Node without opennext preview), getCloudflareContext is
 * unavailable — getDbOrNull() returns null and callers degrade gracefully.
 * Use getDb() (which throws) only in code paths that REQUIRE a database.
 */

/** Returns a PrismaClient, or null if D1 is not available (e.g. Node dev). */
export const getDbOrNull = cache(async (): Promise<PrismaClient | null> => {
  try {
    const ctx = getCloudflareContext();
    if (!ctx?.env?.DB) return null;
    const adapter = new PrismaD1(ctx.env.DB);
    return new PrismaClient({ adapter });
  } catch {
    return null;
  }
});

/** Returns a PrismaClient, or throws if D1 is not available. */
export async function getDb(): Promise<PrismaClient> {
  const db = await getDbOrNull();
  if (!db) throw new Error('D1 database not available');
  return db;
}
