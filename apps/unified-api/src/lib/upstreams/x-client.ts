/**
 * X / Twitter upstream client — calls the scraper.tech aggregator API.
 *
 * Ported and extended from server/xResearch.ts (the canonical implementation).
 * - searchX: POST /search.php  (verified, production-tested)
 * - getXTweet: GET /tweet.php  (documented upstream, defensively parsed)
 * - getXUser: GET /screennames.php?rest_ids=<id>  (documented, bulk endpoint — we take the first result)
 *
 * Auth: Scraper-Key header, value from SCRAPER_X_API_KEY env.
 * Edge-safe: uses global fetch + AbortSignal.timeout, no Node-only deps.
 */

import type { XTweet, XUser, XSearchResult } from './types';
import { UpstreamError } from './types';

const SCRAPER_TECH_BASE_URL = 'https://api.scraper.tech';

export const X_SEARCH_TYPES = ['Top', 'Latest', 'Media'] as const;
export type XSearchType = (typeof X_SEARCH_TYPES)[number];

export interface XSearchInput {
  query: string;
  searchType: XSearchType;
  cursor?: string;
}

// --- env access ---

/** Read SCRAPER_X_API_KEY from process.env (dev) or Cloudflare binding (prod). */
async function getApiKey(): Promise<string> {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  const env = getCloudflareContext().env as Record<string, string | undefined>;
  return process.env.SCRAPER_X_API_KEY || env.SCRAPER_X_API_KEY || '';
}

// --- parsing helpers (defensive, same pattern as original xResearch.ts) ---

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function readString(record: Record<string, unknown> | undefined, key: string): string {
  return typeof record?.[key] === 'string' ? record[key] : '';
}

function readCount(record: Record<string, unknown> | undefined, key: string): number {
  const value = record?.[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value);
  return 0;
}

function normalizeTweet(value: unknown): XTweet | undefined {
  const tweet = asRecord(value);
  const id = readString(tweet, 'tweet_id') || readString(tweet, 'id');
  const text = readString(tweet, 'text');
  const screenName = readString(tweet, 'screen_name') || readString(tweet, 'username');
  if (!id || !text) return undefined;

  const user = asRecord(tweet?.user_info) ?? asRecord(tweet?.user) ?? asRecord(tweet?.author);
  const resolvedScreenName = screenName || readString(user, 'screen_name') || readString(user, 'username');
  return {
    id,
    url: resolvedScreenName
      ? `https://x.com/${encodeURIComponent(resolvedScreenName)}/status/${encodeURIComponent(id)}`
      : `https://x.com/i/status/${encodeURIComponent(id)}`,
    text,
    createdAt: readString(tweet, 'created_at'),
    language: readString(tweet, 'lang'),
    author: {
      name: readString(user, 'name') || resolvedScreenName,
      screenName: resolvedScreenName,
      avatar: readString(user, 'avatar') || readString(user, 'profile_image_url'),
      followers: readCount(user, 'followers_count') || readCount(user, 'followers'),
      verified: user?.verified === true,
    },
    metrics: {
      bookmarks: readCount(tweet, 'bookmarks'),
      favorites: readCount(tweet, 'favorites') || readCount(tweet, 'likes'),
      quotes: readCount(tweet, 'quotes'),
      replies: readCount(tweet, 'replies'),
      retweets: readCount(tweet, 'retweets'),
      views: readCount(tweet, 'views'),
    },
  };
}

// --- public API ---

/** Validate and parse X search input from an API request body. */
export function parseXSearchInput(value: unknown): XSearchInput {
  const input = asRecord(value);
  const query = typeof input?.query === 'string' ? input.query.trim() : '';
  if (!query || query.length > 500) {
    throw new UpstreamError('query must be 1–500 characters', 400, 'invalid-query');
  }

  const searchType = input?.searchType ?? 'Latest';
  if (typeof searchType !== 'string' || !X_SEARCH_TYPES.includes(searchType as XSearchType)) {
    throw new UpstreamError('unsupported search type', 400, 'invalid-search-type');
  }

  const cursor = input?.cursor;
  if (cursor !== undefined && (typeof cursor !== 'string' || cursor.length > 2_000)) {
    throw new UpstreamError('invalid cursor', 400, 'invalid-cursor');
  }

  return { query, searchType: searchType as XSearchType, ...(cursor ? { cursor } : {}) };
}

/** Search X tweets via scraper.tech /search.php. */
export async function searchX(
  input: XSearchInput,
  options: { apiKey?: string; timeoutMs?: number } = {},
): Promise<XSearchResult> {
  const apiKey = options.apiKey ?? (await getApiKey());
  if (!apiKey) {
    throw new UpstreamError('X API key not configured', 503, 'not-configured');
  }

  const url = new URL('/search.php', SCRAPER_TECH_BASE_URL);
  url.searchParams.set('query', input.query);
  url.searchParams.set('search_type', input.searchType);
  if (input.cursor) url.searchParams.set('cursor', input.cursor);

  const payload = await fetchUpstream(url, apiKey, options.timeoutMs);
  const result = asRecord(payload);
  if (!result || !Array.isArray(result.timeline)) {
    throw new UpstreamError('incomplete response from X upstream', 502, 'invalid-response');
  }

  return {
    query: input.query,
    searchType: input.searchType,
    tweets: result.timeline.map(normalizeTweet).filter((t): t is XTweet => Boolean(t)),
    ...(typeof result.next_cursor === 'string' && result.next_cursor
      ? { nextCursor: result.next_cursor }
      : {}),
    ...(typeof result.prev_cursor === 'string' && result.prev_cursor
      ? { previousCursor: result.prev_cursor }
      : {}),
  };
}

/** Get a single tweet by ID via scraper.tech /tweet.php. */
export async function getXTweet(
  id: string,
  options: { apiKey?: string; timeoutMs?: number } = {},
): Promise<XTweet> {
  const apiKey = options.apiKey ?? (await getApiKey());
  if (!apiKey) {
    throw new UpstreamError('X API key not configured', 503, 'not-configured');
  }

  const url = new URL('/tweet.php', SCRAPER_TECH_BASE_URL);
  url.searchParams.set('id', id);

  const payload = await fetchUpstream(url, apiKey, options.timeoutMs);

  // /tweet.php may return a single tweet object or { tweet: {...} } or { data: {...} }
  const tweetRaw =
    asRecord(payload) ??
    asRecord((asRecord(payload))?.tweet) ??
    asRecord((asRecord(payload))?.data);
  const tweet = normalizeTweet(tweetRaw);
  if (!tweet) {
    throw new UpstreamError('tweet not found', 404, 'not-found');
  }
  return tweet;
}

/** Get a user profile by X rest_id via scraper.tech /screennames.php (bulk, take first). */
export async function getXUser(
  id: string,
  options: { apiKey?: string; timeoutMs?: number } = {},
): Promise<XUser> {
  const apiKey = options.apiKey ?? (await getApiKey());
  if (!apiKey) {
    throw new UpstreamError('X API key not configured', 503, 'not-configured');
  }

  const url = new URL('/screennames.php', SCRAPER_TECH_BASE_URL);
  url.searchParams.set('rest_ids', id);

  const payload = await fetchUpstream(url, apiKey, options.timeoutMs);

  // /screennames.php may return { data: [...] } or [...] or { users: [...] }
  const record = asRecord(payload);
  const usersRaw =
    Array.isArray(record?.data)
      ? record!.data
      : Array.isArray(record?.users)
        ? record!.users
        : Array.isArray(payload)
          ? payload
          : [];
  const userRecord = asRecord(usersRaw[0]);
  if (!userRecord) {
    throw new UpstreamError('user not found', 404, 'not-found');
  }

  return {
    id: readString(userRecord, 'rest_id') || readString(userRecord, 'id_str') || id,
    name: readString(userRecord, 'name'),
    screenName: readString(userRecord, 'screen_name'),
    avatar: readString(userRecord, 'avatar') || readString(userRecord, 'profile_image_url'),
    followers: readCount(userRecord, 'followers_count'),
    verified: userRecord.verified === true,
    bio: readString(userRecord, 'description'),
    createdAt: readString(userRecord, 'created_at'),
  };
}

// --- internal ---

async function fetchUpstream(
  url: URL,
  apiKey: string,
  timeoutMs?: number,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { 'Scraper-Key': apiKey },
      signal: AbortSignal.timeout(timeoutMs ?? 30_000),
    });
  } catch {
    throw new UpstreamError('X upstream request failed or timed out', 502, 'network-error');
  }

  if (!response.ok) {
    const code = response.status === 429 ? 'rate-limited' : 'upstream-error';
    const message =
      response.status === 429 ? 'X upstream rate limited, retry later' : 'X upstream request failed';
    throw new UpstreamError(message, 502, code);
  }

  try {
    return await response.json();
  } catch {
    throw new UpstreamError('X upstream returned invalid JSON', 502, 'invalid-response');
  }
}
