/**
 * Reddit upstream client — calls the pre-built Cloudflare Worker that wraps
 * the Reddit OAuth API. The Worker handles Reddit authentication server-side;
 * callers need no key.
 *
 * Endpoints used (all GET, no auth header required):
 *   /api/search?q=&subreddit=&limit=       → post search
 *   /api/trends?subreddit=&sort=&time=&limit=  → subreddit post listing
 *   /api/comments?post_id=&limit=&depth=   → comments for a post
 *
 * Raw Worker responses are snake_case with { success, count, data[] } envelope.
 * This client normalizes to camelCase ISO-timestamp shapes defined in types.ts.
 *
 * Edge-safe: global fetch + AbortSignal.timeout, no Node-only deps.
 */

import type { RedditPost, RedditComment, RedditPostListResult, RedditCommentListResult } from './types';
import { UpstreamError } from './types';

const DEFAULT_BASE_URL = 'https://reddit.laughingliangcl.workers.dev';
const MAX_LIMIT = 100;

// --- env access ---

async function getBaseUrl(): Promise<string> {
  const { getCloudflareContext } = await import('@opennextjs/cloudflare');
  const env = getCloudflareContext().env as Record<string, string | undefined>;
  return process.env.REDDIT_WORKER_BASE_URL || env.REDDIT_WORKER_BASE_URL || DEFAULT_BASE_URL;
}

// --- parsing helpers (raw snake_case → standardized camelCase) ---

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function utcToIso(value: unknown): string {
  // Reddit created_utc is UNIX seconds (number or numeric string)
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isFinite(n) && n > 0 ? new Date(n * 1000).toISOString() : '';
}

function normalizePost(raw: unknown): RedditPost | undefined {
  const r = asRecord(raw);
  if (!r) return undefined;
  const id = typeof r.id === 'string' ? r.id : '';
  if (!id) return undefined;
  return {
    id,
    title: typeof r.title === 'string' ? r.title : '',
    text: typeof r.text === 'string' ? r.text : '',
    score: typeof r.score === 'number' ? r.score : 0,
    comments: typeof r.comments_count === 'number' ? r.comments_count : 0,
    url: typeof r.url === 'string' ? r.url : '',
    createdAt: utcToIso(r.created_utc),
    isSelf: r.is_self === true,
  };
}

function normalizeComment(raw: unknown): RedditComment | undefined {
  const r = asRecord(raw);
  if (!r) return undefined;
  const id = typeof r.id === 'string' ? r.id : '';
  if (!id) return undefined;
  return {
    id,
    author: typeof r.author === 'string' ? r.author : '',
    score: typeof r.score === 'number' ? r.score : 0,
    body: typeof r.body === 'string' ? r.body : '',
    createdAt: utcToIso(r.created_utc),
  };
}

// --- internal fetch ---

async function fetchWorker(
  path: string,
  params: Record<string, string | number | undefined>,
  timeoutMs?: number,
): Promise<unknown> {
  const baseUrl = await getBaseUrl();
  const url = new URL(path, baseUrl);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') url.searchParams.set(key, String(value));
  }

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { 'User-Agent': 'unified-api/1.0' },
      signal: AbortSignal.timeout(timeoutMs ?? 30_000),
    });
  } catch {
    throw new UpstreamError('Reddit upstream request failed or timed out', 502, 'network-error');
  }

  if (!response.ok) {
    throw new UpstreamError(
      `Reddit upstream error (${response.status})`,
      502,
      response.status === 429 ? 'rate-limited' : 'upstream-error',
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new UpstreamError('Reddit upstream returned invalid JSON', 502, 'invalid-response');
  }

  // Worker error envelope: { error: "..." }
  const record = asRecord(payload);
  if (record && typeof record.error === 'string' && record.error) {
    throw new UpstreamError(`Reddit upstream: ${record.error}`, 502, 'upstream-error');
  }

  return payload;
}

// --- public API ---

/** Search Reddit posts by keyword, optionally within a subreddit. */
export async function searchReddit(
  query: string,
  options: { subreddit?: string; limit?: number; timeoutMs?: number } = {},
): Promise<RedditPostListResult> {
  if (!query || query.length > 500) {
    throw new UpstreamError('query must be 1–500 characters', 400, 'invalid-query');
  }
  const limit = Math.min(Math.max(options.limit ?? 25, 1), MAX_LIMIT);

  const payload = await fetchWorker(
    '/api/search',
    { q: query, subreddit: options.subreddit ?? 'all', limit },
    options.timeoutMs,
  );

  const record = asRecord(payload);
  const data = Array.isArray(record?.data) ? record!.data : [];
  return {
    subreddit: options.subreddit ?? 'all',
    posts: data.map(normalizePost).filter((p): p is RedditPost => Boolean(p)),
  };
}

/** List posts from a subreddit (trending/hot/new/top). Maps to /api/trends. */
export async function listPosts(
  subreddit: string,
  options: { sort?: string; time?: string; limit?: number; timeoutMs?: number } = {},
): Promise<RedditPostListResult> {
  if (!subreddit) {
    throw new UpstreamError('subreddit is required', 400, 'invalid-params');
  }
  const limit = Math.min(Math.max(options.limit ?? 25, 1), MAX_LIMIT);

  const payload = await fetchWorker(
    '/api/trends',
    { subreddit, sort: options.sort ?? 'hot', time: options.time ?? 'week', limit },
    options.timeoutMs,
  );

  const record = asRecord(payload);
  const data = Array.isArray(record?.data) ? record!.data : [];
  return {
    subreddit,
    posts: data.map(normalizePost).filter((p): p is RedditPost => Boolean(p)),
  };
}

/** Get comments for a Reddit post. Maps to /api/comments. */
export async function getComments(
  postId: string,
  options: { limit?: number; timeoutMs?: number } = {},
): Promise<RedditCommentListResult> {
  if (!postId) {
    throw new UpstreamError('post_id is required', 400, 'invalid-params');
  }
  const limit = Math.min(Math.max(options.limit ?? 25, 1), MAX_LIMIT);

  const payload = await fetchWorker(
    '/api/comments',
    { post_id: postId, limit },
    options.timeoutMs,
  );

  const record = asRecord(payload);
  const data = Array.isArray(record?.data) ? record!.data : [];
  return {
    postId,
    comments: data.map(normalizeComment).filter((c): c is RedditComment => Boolean(c)),
  };
}
