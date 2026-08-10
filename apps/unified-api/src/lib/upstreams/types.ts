/**
 * Shared types for upstream data clients (X / Twitter via scraper.tech, Reddit
 * via the Cloudflare Worker). These are the standardized shapes that the
 * /v1/* API routes return to callers — upstream raw fields are normalized into
 * these in the client modules.
 */

/** Standardized X / Twitter tweet. Matches the XResearchTweet shape from the
 * original server/xResearch.ts and the JSON sample on the /docs page. */
export interface XTweet {
  id: string;
  url: string;
  text: string;
  createdAt: string;
  language: string;
  author: {
    name: string;
    screenName: string;
    avatar: string;
    followers: number;
    verified: boolean;
  };
  metrics: {
    bookmarks: number;
    favorites: number;
    quotes: number;
    replies: number;
    retweets: number;
    views: number;
  };
}

/** Standardized X search result with cursor pagination. */
export interface XSearchResult {
  query: string;
  searchType: string;
  tweets: XTweet[];
  nextCursor?: string;
  previousCursor?: string;
}

/** Standardized X user profile. */
export interface XUser {
  id: string;
  name: string;
  screenName: string;
  avatar: string;
  followers: number;
  verified: boolean;
  bio: string;
  createdAt: string;
}

/** Standardized Reddit post. camelCase, ISO timestamps. */
export interface RedditPost {
  id: string;
  title: string;
  text: string;
  score: number;
  comments: number;
  url: string;
  createdAt: string;
  isSelf: boolean;
}

/** Standardized Reddit comment. */
export interface RedditComment {
  id: string;
  author: string;
  score: number;
  body: string;
  createdAt: string;
}

/** Reddit post-list result with pagination cursor (if upstream provides one). */
export interface RedditPostListResult {
  subreddit: string;
  posts: RedditPost[];
}

/** Reddit comment-list result. */
export interface RedditCommentListResult {
  postId: string;
  comments: RedditComment[];
}

/** Error thrown by upstream clients. Carries an HTTP-ish status code and a
 * stable error code string for the API layer to surface. */
export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly statusCode: number,
    readonly code: string,
  ) {
    super(message);
  }
}
