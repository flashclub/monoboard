import NextAuth from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Google from 'next-auth/providers/google';
import { authConfig } from './auth.config';

/**
 * Full Auth.js config (server-only). Imports providers + extends authConfig.
 *
 * JWT strategy: session data is encrypted in a cookie, not stored in DB.
 * No adapter is configured, so Auth.js does NOT write to the database —
 * user/account persistence is handled separately if needed in a future iteration.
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
      // Initial sign-in: stash user info
      if (account && user) {
        token.id = user.id;
        token.plan = 'free'; // default; upgraded after first successful checkout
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
