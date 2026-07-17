# @@SAAS_TITLE@@

A SaaS application generated from the MonoBoard `nextjs` template.

## Stack

- **Framework:** Next.js (App Router)
- **Auth:** Auth.js v5 (JWT strategy, GitHub + Google OAuth)
- **Billing:** Stripe (Free + Pro subscription, webhook-created customer)
- **Database:** Cloudflare D1 + Prisma (`@prisma/adapter-d1`)
- **Deployment:** Cloudflare Workers (`@opennextjs/cloudflare`)

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env
cp .dev.vars.example .dev.vars
```

Fill in:

- `AUTH_SECRET` — generate with `openssl rand -base64 32`
- GitHub OAuth credentials — https://github.com/settings/developers
- Google OAuth credentials — https://console.cloud.google.com/apis/credentials
- Stripe keys — https://dashboard.stripe.com/apikeys
- `NEXT_PUBLIC_STRIPE_PRO_PRICE_ID` — the `price_xxx` for your Pro plan

### 3. Create the D1 database

```bash
wrangler d1 create @@D1_DB_NAME@@
```

Paste the returned `database_id` into `wrangler.jsonc`.

### 4. Apply migrations

```bash
pnpm db:migrate:local    # local dev DB
pnpm db:migrate:remote   # production DB (when ready)
```

### 5. Run in development

```bash
pnpm dev          # Node-based dev server (fast)
pnpm dev:edge     # Simulated Workers env (validate edge compatibility before deploy)
```

Open http://localhost:3000.

## Deploying

```bash
pnpm build
pnpm deploy
```

Set production secrets with:

```bash
wrangler secret put AUTH_SECRET
wrangler secret put GITHUB_CLIENT_SECRET
wrangler secret put GOOGLE_CLIENT_SECRET
wrangler secret put STRIPE_SECRET_KEY
wrangler secret put STRIPE_WEBHOOK_SECRET
```

## Stripe webhook setup

In the Stripe dashboard, create a webhook endpoint pointing to:

```
https://<your-domain>/api/stripe/webhook
```

Subscribe to:

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

## Architecture notes

- **JWT sessions:** session data lives in an encrypted cookie, not the database.
  This avoids Prisma-in-middleware pitfalls on the edge runtime.
- **Stripe customer created on checkout:** the checkout session uses
  `customer_email` (not `customer`), so no Stripe Customer exists until payment
  succeeds. The webhook then creates the `StripeCustomer` row.
- **Plan propagation:** after a successful checkout, the user's `plan` in the
  JWT updates on their next request. Expect a short delay (minutes).
- **Edge-safe middleware:** `middleware.ts` imports only `auth.config.ts`
  (no Prisma). The full config lives in `auth.ts` (server-only).

## Monoboard metadata

This app is tagged with `monoboard.category: "saas"` in `package.json` so the
MonoBoard dashboard recognizes it as a SaaS product.
