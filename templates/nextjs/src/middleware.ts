import NextAuth from 'next-auth';
import { authConfig } from './lib/auth.config';

// Construct the middleware ONLY from the edge-safe config.
// Do NOT import from ./lib/auth.ts here — it pulls Prisma into the bundle.
export default NextAuth(authConfig).auth;

export const config = {
  // Run middleware on all routes except static assets and the webhook.
  // /api/stripe/webhook must be public (Stripe has no session cookie).
  matcher: ['/((?!api/stripe/webhook|_next/static|_next/image|favicon.ico|public).*)'],
};
