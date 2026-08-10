# Lemon Squeezy checkout custom data contract

Verified against the official Lemon Squeezy documentation on 2026-07-18.

## Contents

- [Canonical mapping](#canonical-mapping)
- [Shareable checkout URLs](#shareable-checkout-urls)
- [Checkouts API](#checkouts-api)
- [Lemon.js and Next.js](#lemonjs-and-nextjs)
- [Webhook retrieval](#webhook-retrieval)
- [Prefill fields are separate](#prefill-fields-are-separate)
- [Security and correctness](#security-and-correctness)
- [Official sources](#official-sources)

## Canonical mapping

The same logical value has three different representations:

| Stage | Exact path for `user_id` |
| --- | --- |
| Shareable URL input | `checkout[custom][user_id]=user_123` |
| Checkouts API input | `data.attributes.checkout_data.custom.user_id` |
| Webhook output | `meta.custom_data.user_id` |

These are not interchangeable aliases.

## Shareable checkout URLs

An original shareable checkout URL contains `/checkout/buy/`:

```text
https://STORE.lemonsqueezy.com/checkout/buy/VARIANT_ID
```

Append custom fields under the `checkout[custom]` query object:

```text
https://STORE.lemonsqueezy.com/checkout/buy/VARIANT_ID?checkout[custom][user_id]=user_123&checkout[custom][campaign_id]=launch_2026
```

Do not build that string manually. The canonical TypeScript implementation is:

```ts
export function withLemonSqueezyCustomData(
  baseUrl: string,
  customData: Record<string, string>,
) {
  const url = new URL(baseUrl);

  for (const [key, value] of Object.entries(customData)) {
    url.searchParams.set(`checkout[custom][${key}]`, value);
  }

  return url.toString();
}
```

`URLSearchParams` may serialize square brackets as `%5B` and `%5D`. That is normal URL encoding; reading the URL with `searchParams.get("checkout[custom][user_id]")` returns the intended value.

This method also correctly:

- chooses `?` or `&`;
- preserves existing query parameters;
- encodes spaces, Unicode, `&`, `=`, `#`, and other reserved characters;
- places the query before a URL fragment.

When a customer opens a shareable link, Lemon Squeezy converts it into a customer-specific `/checkout/?cart=...` URL. The official guide says cart URLs are single-use and must not be shared or reused.

## Checkouts API

For `POST https://api.lemonsqueezy.com/v1/checkouts`, use JSON:API and put custom data inside `checkout_data.custom`:

```ts
const response = await fetch("https://api.lemonsqueezy.com/v1/checkouts", {
  method: "POST",
  headers: {
    Accept: "application/vnd.api+json",
    "Content-Type": "application/vnd.api+json",
    Authorization: `Bearer ${process.env.LEMON_SQUEEZY_API_KEY}`,
  },
  body: JSON.stringify({
    data: {
      type: "checkouts",
      attributes: {
        checkout_data: {
          custom: {
            user_id: "user_123",
            campaign_id: "launch_2026",
          },
        },
      },
      relationships: {
        store: { data: { type: "stores", id: "1" } },
        variant: { data: { type: "variants", id: "1" } },
      },
    },
  }),
});
```

Keep the API key server-side. The response contains a signed `/checkout/custom/` URL. Pass that returned URL to the browser unchanged; do not append custom query parameters after creation because the custom data belongs in the creation request.

## Lemon.js and Next.js

Lemon.js controls how a checkout URL opens; it does not introduce another custom-data shape.

For a shareable link, build the final URL first and use it as the anchor `href`:

```tsx
<a className="lemonsqueezy-button" href={checkoutUrl}>
  Buy now
</a>
```

For an API-created checkout, pass the returned signed URL unchanged:

```ts
window.LemonSqueezy.Url.Open(checkoutUrl);
```

The official Next.js guide loads Lemon.js from its CDN with `next/script`. It also notes that dynamically rendered buttons may require `window.createLemonSqueezy()` after mounting so listeners are attached.

Do not use the frontend `Checkout.Success` event as the authoritative payment record. It is useful for immediate UI feedback, while durable subscription or entitlement updates belong in verified webhooks.

## Webhook retrieval

Custom checkout data is returned in Order, Subscription, and License Key related webhook events:

```json
{
  "meta": {
    "event_name": "subscription_created",
    "custom_data": {
      "user_id": "user_123",
      "campaign_id": "launch_2026"
    }
  },
  "data": {
    "type": "subscriptions"
  }
}
```

Read `payload.meta?.custom_data`; do not look for custom values under `data.attributes`.

Before parsing or using the data:

1. Read the raw request body.
2. Compute the HMAC SHA-256 hex digest with the webhook signing secret.
3. Compare it with the `X-Signature` header using a timing-safe comparison.
4. Parse JSON only after the signature passes.
5. Validate that required custom keys exist and match the local identifier format.
6. Process webhook events idempotently because delivery can be retried.

Custom data may be absent, so webhook types must model it as optional and reject missing correlation data explicitly when the application requires it.

## Prefill fields are separate

Prefill fields share the outer `checkout[...]` query shape but are not custom metadata:

| Purpose | Shareable URL | Checkouts API |
| --- | --- | --- |
| Email | `checkout[email]` | `checkout_data.email` |
| Name | `checkout[name]` | `checkout_data.name` |
| Country | `checkout[billing_address][country]` | `checkout_data.billing_address.country` |
| ZIP/postal code | `checkout[billing_address][zip]` | `checkout_data.billing_address.zip` |
| Tax number | `checkout[tax_number]` | `checkout_data.tax_number` |
| Discount code | `checkout[discount_code]` | `checkout_data.discount_code` |

The country value must use an ISO 3166-1 alpha-2 code. Custom correlation keys still belong only under `checkout[custom][...]` or `checkout_data.custom`.

## Security and correctness

- Send stable opaque local identifiers instead of email addresses or authorization claims.
- Send only the keys required to correlate the checkout.
- Never include API keys, session tokens, passwords, license secrets, or private customer data.
- Assume URL query values can appear in browser history, logs, analytics, referrers, and screenshots.
- Treat custom data originating in a browser URL as attacker-controlled. A valid Lemon Squeezy webhook signature proves the webhook sender, not that the original browser-supplied metadata was authorized.
- Confirm the Lemon Squeezy store, variant, product, event type, test mode, payment status, and local user relationship before granting access.

## Official sources

- [Passing Custom Data](https://docs.lemonsqueezy.com/help/checkout/passing-custom-data)
- [Pre-Filled Checkout Fields](https://docs.lemonsqueezy.com/help/checkout/prefilled-checkout-fields)
- [Create a Checkout API](https://docs.lemonsqueezy.com/api/checkouts/create-checkout)
- [Taking Payments](https://docs.lemonsqueezy.com/guides/developer-guide/taking-payments)
- [Using Lemon.js with Frameworks and Libraries](https://docs.lemonsqueezy.com/help/lemonjs/using-with-frameworks-libraries)
- [Opening Overlays with Lemon.js](https://docs.lemonsqueezy.com/help/lemonjs/opening-overlays)
- [Webhook Requests](https://docs.lemonsqueezy.com/help/webhooks/webhook-requests)
- [Signing Requests](https://docs.lemonsqueezy.com/help/webhooks/signing-requests)
- [Webhook Event Types](https://docs.lemonsqueezy.com/help/webhooks/event-types)

