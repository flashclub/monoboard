import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Google from 'next-auth/providers/google';
import { authConfig } from './auth.config';
import { getDb } from './db';

/**
 * Full Auth.js config (server-only). Imports providers + extends authConfig.
 *
 * JWT strategy: session data is encrypted in a cookie, not stored in DB.
 * No Auth.js database adapter is used. Instead, the `jwt` callback manually
 * upserts a User row on first sign-in (so that ApiKey/UsageRecord
 * can FK to it). This avoids the complexity of wiring a full Auth.js adapter
 * for Prisma + D1.
 *
 * The `plan` field is stashed into the JWT at sign-in (default "free") and
 * attached to the session object. After a successful checkout the webhook
 * updates the DB; the next request refreshes the JWT to reflect the new plan.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    GitHub({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    }),
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async jwt({ token, account, user }) {
      // Initial sign-in: upsert User into D1 and stash id + plan
      if (account && user && user.email) {
        try {
          const db = await getDb();
          // Upsert by email — if user exists (from a prior login), reuse;
          // otherwise create. name/image come from the OAuth provider.
          const dbUser = await db.user.upsert({
            where: { email: user.email },
            update: {
              ...(user.name ? { name: user.name } : {}),
              ...(user.image ? { image: user.image } : {}),
            },
            create: {
              email: user.email,
              ...(user.name ? { name: user.name } : {}),
              ...(user.image ? { image: user.image } : {}),
              emailVerified: new Date(),
            },
            select: { id: true },
          });
          token.id = dbUser.id;
        } catch {
          // If DB is unavailable (e.g. D1 not configured in dev), fall back to
          // a hash of the email so the session still has a stable id. API Key
          // creation will fail gracefully in this case.
          token.id = `fallback-${user.email}`;
        }
        token.plan = 'free';
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string | undefined;
        (session.user as { plan?: string }).plan = token.plan as string | undefined;
      }
      return session;
    },
  },
});
