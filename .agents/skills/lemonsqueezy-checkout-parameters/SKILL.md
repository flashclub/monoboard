---
name: lemonsqueezy-checkout-parameters
description: Build, review, or debug Lemon Squeezy checkout custom parameters and metadata without mixing URL query syntax, Checkouts API JSON, Lemon.js overlays, or webhook payload paths. Use for Lemon Squeezy checkout links, custom data, user_id or campaign_id metadata, prefilled checkout fields, Next.js buy buttons, API-created checkouts, and reading meta.custom_data from Order, Subscription, or License Key webhooks.
---

# Lemon Squeezy Checkout Parameters

Prevent custom checkout data from being lost or written to the wrong layer.

## Required reference

Read [references/official-contract.md](references/official-contract.md) before changing an integration. It contains the verified field mapping, official source links, and canonical TypeScript examples.

## Decide the integration path

Identify the path from the existing code before editing:

| Path | Write custom data here | Read it here |
| --- | --- | --- |
| Shareable `/checkout/buy/` URL | `checkout[custom][key]` query parameter | `meta.custom_data.key` in supported webhooks |
| `POST /v1/checkouts` | `data.attributes.checkout_data.custom.key` | `meta.custom_data.key` in supported webhooks |
| Lemon.js overlay | Build or receive one of the URLs above, then pass it unchanged to Lemon.js | Do not read durable billing state from the overlay |

Do not translate syntax from one row into another.

## Workflow

1. Inspect the current checkout URL or API request and webhook handler.
2. Classify it as a shareable URL, API-created checkout, or Lemon.js display layer.
3. List the minimal custom keys required to correlate the purchase with local data.
4. Apply exactly one canonical pattern from the reference.
5. Verify the generated URL or JSON structure before opening checkout.
6. Verify the webhook signature against the raw request body before parsing or trusting `meta.custom_data`.
7. Validate custom values and use Lemon Squeezy object IDs plus idempotent webhook handling for durable state.

## Hard rules

- Never concatenate checkout query strings by hand.
- Use the platform `URL` and `URLSearchParams` APIs for shareable URLs.
- Use `checkout[custom][key]` only in a shareable checkout URL.
- Use `checkout_data.custom` only inside Checkouts API JSON.
- Read returned custom data from webhook `meta.custom_data`, not `data.attributes`.
- Never append custom data to a signed `/checkout/custom/` URL. Put it in the API request that creates the checkout.
- Never reuse or share a customer-specific `/checkout/?cart=...` URL.
- Preserve existing query parameters such as `embed`, `logo`, `discount_code`, or affiliate data.
- Pass only minimal identifiers. Do not put secrets, API keys, authorization claims, or sensitive personal data in checkout metadata.
- Treat browser-provided values as untrusted even if Lemon Squeezy returns them in a signed webhook.
- Do not mark a user paid from a frontend `Checkout.Success` event; update durable state from a verified webhook.

## Build a shareable URL

Prefer the bundled deterministic builder when checking or constructing a URL:

```bash
node skills/lemonsqueezy-checkout-parameters/scripts/build-checkout-url.mjs \
  'https://store.example.com/checkout/buy/VARIANT_ID?embed=1' \
  --custom user_id=user_123 \
  --custom campaign_id=launch_2026
```

The builder accepts only original `/checkout/buy/` links, preserves existing parameters, and URL-encodes keys and values. Use its implementation as the TypeScript pattern when integrating directly into an app.

## Build an API checkout

Keep the API key and checkout creation on the server. Send custom data as an object:

```json
{
  "data": {
    "type": "checkouts",
    "attributes": {
      "checkout_data": {
        "custom": {
          "user_id": "user_123"
        }
      }
    }
  }
}
```

Include the required `store` and `variant` relationships shown in the reference. Return only the generated checkout URL to the browser.

## Verify the result

For URL work, parse the final value again instead of checking visual text:

```ts
const parsed = new URL(checkoutUrl);

if (parsed.searchParams.get("checkout[custom][user_id]") !== userId) {
  throw new Error("Lemon Squeezy user_id is missing or malformed");
}
```

Run the bundled regression tests after editing the builder or borrowing its logic:

```bash
node --test skills/lemonsqueezy-checkout-parameters/scripts/build-checkout-url.test.mjs
```

Then run the target application's typecheck and tests. If live credentials or checkout navigation are unavailable, state that the integration was structurally validated but not exercised against Lemon Squeezy.

## Stop conditions

Stop and consult current official documentation when:

- the code uses a checkout path other than `/checkout/buy/` or `/checkout/custom/`;
- a requested field is not documented in the reference;
- the integration modifies price, product, variant, quantity, tax, or discounts rather than correlation metadata;
- the expected webhook is not an Order, Subscription, or License Key related event;
- existing behavior conflicts with the official contract.

