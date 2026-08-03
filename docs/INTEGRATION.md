# Mirror SDK — integration notes (seller site + Pay)

Canonical public guides: [Mirror SDK](https://docs.licensechain.app/guides/mirror-sdk/) and [Pay Mirror API](https://docs.licensechain.app/guides/pay-mirror-api/) (preconditions, upstream errors, env, Stripe strict mode, payload fields). This file summarizes rules that apply when you use `@licensechain/mirror-sdk` **and** a seller backend route before redirecting to Pay.

## Preconditions (your backend may return 4xx)

Before calling `buildMirrorPayload` / redirecting to Pay, your API might reject the request:

- Example: **403** — listing not verified for credit purchase.
- Example: **400** — wrong product for the selected checkout flow.

**Rule:** Return a clear message to the client. Do not collapse these into a generic "payment failed" string.

## Mandatory: surface upstream errors

If your Next.js route (or any BFF) wraps `POST /v1/.../checkout` (or similar), propagate:

- `upstreamStatus` — original HTTP status when useful (especially **4xx**).
- `upstreamMessage` — human-readable reason from your API.

**Before (masks root cause):**

```ts
if (!res.ok) throw new Error(data.error || "Failed to prepare checkout");
```

**After:**

```ts
const data = await res.json() as { error?: string; upstreamMessage?: string };
if (!res.ok) {
  const message =
    typeof data.upstreamMessage === "string" && data.upstreamMessage.trim() !== ""
      ? data.upstreamMessage.trim()
      : (data.error ?? "Failed to prepare checkout");
  throw new Error(message);
}
```

## SDK scope vs seller backend

| Layer | Responsibility |
|-------|----------------|
| **Seller API** | Auth, order creation, business rules (verified listing), env-correct `API_BASE_URL` |
| **This SDK** | Payload encryption, checkout URL, callback signature check, `verifyPurchase` to Pay |

The SDK does **not** replace your order API; it only helps with the Pay mirror contract after your backend approves the sale.

## Environment variables (seller site)

Mirror integrators need **only** server-side secrets and URLs on the seller site:

```env
# Product callback secret from Dashboard / POST /v1/products
MIRROR_CALLBACK_SECRET=...

# Your HTTPS return URLs (passed into buildMirrorPayload)
# thanksPage / cancelUrl — not env names Pay reads; they go inside the payload
```

**Do not** put Stripe `sk_test_` / `sk_live_` keys on the seller website for Mirror checkout. Pay hosts Stripe; test vs live is determined by the Pay product and Dashboard configuration.

Pay checkout URL is always `https://pay.licensechain.app` (same host for dev smoke tests against test products).

## Payload fields (`buildMirrorPayload`)

The SDK emits this JSON (base64url-encoded as `?payload=`):

| Field | Required | Notes |
|-------|----------|-------|
| `TOKEN` | Yes | Opaque order/session id from your backend |
| `CLIENT_EMAIL` | Yes | AES-256-GCM encrypted with key derived from `TOKEN` |
| `MIRROR_PAGE_CALLBACK_SECRET` | Yes | Product `callbackSecret` — server-side only |
| `THANKS_PAGE` | Yes | HTTPS success URL; Pay reads before `?success_url=` |
| `CANCEL_URL` | Yes | HTTPS cancel URL; Pay reads before `?cancel_url=` |

Pay resolves redirects in that priority order. Legacy query params (`token`, `success_url`, `cancel_url`) remain fallbacks.

## Callback signature verification (after redirect)

After payment, `THANKS_PAGE` or `CANCEL_URL` receives query params:

- `status` — `successful`, `pending`, or `canceled`
- `LCG` — license key when `status=successful`
- `signature` — HMAC-SHA256 over the canonical query string

**Fail closed:** reject missing or invalid `signature` before trusting `status` or `LCG`.

### Canonical signing rule

1. Remove `signature` from query params.
2. Sort remaining keys alphabetically.
3. Build canonical query: `new URLSearchParams(sortedEntries).toString()`.
4. Compute `HMAC_SHA256(canonicalQuery, callbackSecret)` as hex.
5. Constant-time compare with incoming `signature`.

### SDK usage

```ts
import { verifyCallbackSignature } from "@licensechain/mirror-sdk";

const url = new URL(request.url);
const valid = verifyCallbackSignature(url.toString(), process.env.MIRROR_CALLBACK_SECRET!);
if (!valid) {
  return Response.json({ ok: false, error: "Invalid signature" }, { status: 401 });
}

const status = url.searchParams.get("status") ?? "";
const lcg = url.searchParams.get("LCG") ?? "";
```

### Confirm purchase (required second step)

After signature passes, call Pay from your backend:

`POST https://pay.licensechain.app/api/checkout/mirror/validate`

```json
{ "license": "<LCG>", "email": "buyer@example.com" }
```

Fulfill only when `"verified": true`. The SDK wraps this as `verifyPurchase({ apiBaseUrl, license, email })`.

### Minimum production checks

- Reject if `signature` missing or invalid.
- Accept only known statuses (`successful`, `pending`, `canceled`).
- Require `LCG` when `status=successful`.
- Call validate API before granting access.
- Stripe cancel navigation uses Pay return flow; expect signed `status=canceled` on `CANCEL_URL`.

## Pay URLs

- Checkout: `https://pay.licensechain.app/checkout/{productId}?payload=...`
- Validate: `POST https://pay.licensechain.app/api/checkout/mirror/validate`
- Return handler: `https://pay.licensechain.app/api/checkout/return`

## Framework examples

- [Next.js App Router](./examples/nextjs-app-router.md)
- Language references: `examples/javascript`, `examples/php`, `examples/python`, `examples/go`, `examples/rust`

## Related docs

- [Mirror SDK guide](https://docs.licensechain.app/guides/mirror-sdk/)
- [Pay Mirror API](https://docs.licensechain.app/guides/pay-mirror-api/)
- [Signing models](https://docs.licensechain.app/guides/webhook-signing-models/)
