import { createHash, randomBytes } from 'node:crypto';
import { getDb } from '@/lib/db';

/**
 * API Key authentication + management.
 *
 * Keys are formatted `ua_live_<random>`. The full key is never stored — only
 * its SHA-256 hex hash (ApiKey.hash column). On creation the plaintext is
 * returned once to the caller; subsequent lookups match by hash.
 *
 * authenticateApiKey() is the entry point for /v1/* routes: it reads the
 * Bearer token, hashes it, and looks up a non-revoked key in D1.
 */

const KEY_PREFIX = 'ua_live_';
const RANDOM_BYTES = 24; // 24 bytes → 48 hex chars → total key length ~55

/** Result of successful API key authentication. */
export interface AuthenticatedKey {
  apiKeyId: string;
  userId: string;
  keyName: string;
}

/** SHA-256 hex hash of a string. */
export function hashKey(rawKey: string): string {
  return createHash('sha256').update(rawKey).digest('hex');
}

/** Generate a new plaintext API key. Returns { rawKey (show once), hash, prefix, last4 }. */
export function generateApiKey() {
  const random = randomBytes(RANDOM_BYTES).toString('hex');
  const rawKey = `${KEY_PREFIX}${random}`;
  return {
    rawKey,
    hash: hashKey(rawKey),
    prefix: rawKey.slice(0, 8),
    last4: rawKey.slice(-4),
  };
}

/**
 * Authenticate an incoming /v1/* request by its Bearer token.
 * Throws ApiAuthError(401) if the key is missing, invalid, or revoked.
 */
export async function authenticateApiKey(authHeader: string | null): Promise<AuthenticatedKey> {
  if (!authHeader) {
    throw new ApiAuthError('Missing Authorization header', 401, 'unauthorized');
  }

  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new ApiAuthError('Invalid Authorization header format', 401, 'unauthorized');
  }

  const rawKey = match[1].trim();
  const hash = hashKey(rawKey);

  const db = await getDb();
  const apiKey = await db.apiKey.findUnique({
    where: { hash },
    select: { id: true, userId: true, name: true, revokedAt: true },
  });

  if (!apiKey || apiKey.revokedAt) {
    throw new ApiAuthError('Invalid or revoked API key', 401, 'unauthorized');
  }

  return { apiKeyId: apiKey.id, userId: apiKey.userId, keyName: apiKey.name };
}

/** HTTP-error class for auth failures, carries a status code + stable code. */
export class ApiAuthError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code: string,
  ) {
    super(message);
  }
}
