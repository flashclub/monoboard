/**
 * Type declarations for Cloudflare Workers bindings declared in wrangler.jsonc.
 *
 * The template's `db.ts`, `stripe.ts`, and `env.ts` all read bindings off
 * `getCloudflareContext().env`, but the env shape was never declared — so the
 * build's type-check failed before any D1 database was configured. This file
 * mirrors the bindings in `wrangler.jsonc` (ASSETS asset binding, DB D1
 * binding) so those modules type-check out of the box.
 *
 * Secrets (STRIPE_SECRET_KEY, AUTH_SECRET, OAuth creds, etc.) are accessed as
 * plain string keys and are intentionally not enumerated here.
 */
interface CloudflareEnv {
  /** Static-assets binding (Cloudflare Workers Sites / assets). */
  ASSETS: unknown;
  /** D1 database binding. See wrangler.jsonc `d1_databases[].binding = "DB"`. */
  DB: D1Database;
  /** Indexed access for secret env values not enumerated above. */
  [key: string]: string | D1Database | unknown;
}
