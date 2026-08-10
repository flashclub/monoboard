import createIntlMiddleware from 'next-intl/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import NextAuth from 'next-auth';
import { authConfig } from '@/lib/auth.config';
import { routing } from '@/i18n/routing';

/**
 * Combined middleware: next-intl (locale prefix + negotiation) runs first,
 * then NextAuth authorization. next-intl must run first because authConfig's
 * `authorized` callback expects locale-stripped paths, and the signIn redirect
 * it can trigger needs the locale prefix to land on the right localized login.
 */
const intlMiddleware = createIntlMiddleware(routing);

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  // First, let next-intl handle locale prefixing / negotiation. It may
  // redirect (e.g. / → /en) or rewrite the locale segment.
  const intlResponse = intlMiddleware(req);

  // Determine whether the (locale-stripped) path requires auth. We reuse the
  // same logic as authConfig.authorized by delegating to NextAuth's `auth`
  // wrapper, which already invoked `authorized` and set req.auth. If auth is
  // missing on a protected route, NextAuth redirects to signIn ('/login'); we
  // then rewrite that redirect to include the active locale prefix.
  if (!req.auth && isProtected(req)) {
    const locale = localeFromPath(req.nextUrl.pathname) ?? routing.defaultLocale;
    const loginUrl = new URL(`/${locale}/login`, req.url);
    loginUrl.searchParams.set('callbackUrl', req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return intlResponse;
});

/** True if the locale-stripped path is a protected route (dashboard/billing). */
function isProtected(req: NextRequest): boolean {
  const localeRegex = new RegExp(`^/(${routing.locales.join('|')})(?=/|$)`);
  const path = req.nextUrl.pathname.replace(localeRegex, '');
  return path.startsWith('/dashboard') || path.startsWith('/billing');
}

/** Extract the locale prefix from a pathname, or null if none. */
function localeFromPath(pathname: string): string | null {
  const match = pathname.match(new RegExp(`^/(${routing.locales.join('|')})(?=/|$)`));
  return match ? match[1] : null;
}

export const config = {
  // Match all paths except static assets, Next internals, and API routes.
  // Both /api/* (auth, stripe, keys) and /v1/* (data endpoints) are
  // locale-agnostic and must bypass the next-intl middleware.
  matcher: ['/((?!api|v1|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
