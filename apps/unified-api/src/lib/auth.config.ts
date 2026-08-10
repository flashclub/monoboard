import type { NextAuthConfig } from 'next-auth';
import { routing } from '@/i18n/routing';

/**
 * Edge-safe Auth.js config.
 *
 * This module is imported by middleware.ts, which runs on the edge runtime.
 * It MUST NOT import Prisma, @prisma/client, or any Node-only code —
 * doing so pulls the Prisma WASM engine into the edge bundle and breaks.
 *
 * Paths arrive locale-prefixed (e.g. /en/dashboard, /zh/login) because the
 * next-intl middleware runs first. We strip the leading locale segment before
 * matching so the protection rules stay locale-agnostic.
 */
export const authConfig: NextAuthConfig = {
  pages: {
    signIn: '/login',
  },
  // Empty providers here: the full provider list lives in auth.ts (server-only).
  // Middleware only needs to know whether a session exists, not how to sign in.
  providers: [],
  session: { strategy: 'jwt' },
  // trustHost is REQUIRED behind Cloudflare's reverse proxy.
  trustHost: true,
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      // Strip a leading /<locale> so matching works under locale-prefixed URLs.
      const localeRegex = new RegExp(`^/(${routing.locales.join('|')})(?=/|$)`);
      const path = request.nextUrl.pathname.replace(localeRegex, '');
      const isLoginPage = path.startsWith('/login');
      const isApiAuth = path.startsWith('/api/auth');
      const isStripeWebhook = path.startsWith('/api/stripe/webhook');

      // Public routes: login, auth callbacks, stripe webhook.
      if (isLoginPage || isApiAuth || isStripeWebhook) return true;

      const protectedPath = path.startsWith('/dashboard') || path.startsWith('/billing');
      if (protectedPath) {
        return isLoggedIn;
      }
      return true;
    },
  },
};
