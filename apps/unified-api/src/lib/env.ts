import { z } from 'zod';

// Public env vars (exposed to the client via NEXT_PUBLIC_ prefix)
const publicEnvSchema = z.object({
  NEXT_PUBLIC_STRIPE_PRO_PRICE_ID: z.string().optional(),
});

// Private env vars (server-only). Accessed via getCloudflareContext().env on
// Workers, or process.env in `next dev` (Node). All optional so the build
// doesn't fail when secrets aren't set yet — they're configured via
// `wrangler secret put` at deploy time.
const serverEnvSchema = z.object({
  AUTH_SECRET: z.string().optional(),
  AUTH_TRUST_HOST: z.string().optional().default('true'),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  // Upstream data source credentials (read ad-hoc in upstream clients)
  SCRAPER_X_API_KEY: z.string().optional(),
  REDDIT_WORKER_BASE_URL: z.string().optional(),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getPublicEnv(): PublicEnv {
  return publicEnvSchema.parse({
    NEXT_PUBLIC_STRIPE_PRO_PRICE_ID: process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID,
  });
}

// Helper for Node `next dev` mode — reads from process.env.
// On Workers, callers read env from getCloudflareContext().env directly.
export function getServerEnvFromProcess(): ServerEnv {
  return serverEnvSchema.parse(process.env);
}
