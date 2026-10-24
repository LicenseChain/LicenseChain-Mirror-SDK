# LicenseChain Mirror SDK

Official SDK for LicenseChain Pay Mirror Payload strict mode.

## Integration guide (read this)

- **This repo:** [`docs/INTEGRATION.md`](./docs/INTEGRATION.md) — callback verify, payload fields, env (no seller Stripe keys).
- **Examples:** [`docs/examples/nextjs-app-router.md`](./docs/examples/nextjs-app-router.md) — App Router BFF + button.
- **Docs site:** [Mirror SDK guide](https://docs.licensechain.app/guides/mirror-sdk/) · [Pay Mirror API](https://docs.licensechain.app/guides/pay-mirror-api/) · [Signing models](https://docs.licensechain.app/guides/webhook-signing-models/)

**Rule:** Integrators must **not** mask seller-backend failures. Prefer `upstreamMessage` + correct **4xx** HTTP status in your BFF route.

## Capabilities

| Feature | Function |
|---------|----------|
| Mirror payload (AES-256-GCM `CLIENT_EMAIL`) | `buildMirrorPayload()` |
| Checkout URL | `buildMirrorCheckoutUrl()` |
| Redirect callback HMAC verify | `verifyCallbackSignature()` |
| Pay validate API | `verifyPurchase()` → `POST /api/checkout/mirror/validate` |

Supported runtimes: Node.js / TypeScript (primary). Reference examples: JavaScript, PHP, Python, Go, Rust.

## Limitations

- **No order API** — your seller backend must create orders, enforce business rules, and return clear 4xx before redirecting to Pay.
- **No subscription renewals** — use Pay `POST /api/checkout/mirror/subscription/charge` from your backend (see [Pay Mirror API](https://docs.licensechain.app/guides/pay-mirror-api/)).
- **Server-side only** — do not call payload builders or verification from untrusted clients.
- **Strict mode only** — unsigned or legacy checkout flows are not supported.

## Security: `callbackSecret`

The product `callbackSecret` (Dashboard or Core API `POST /v1/products`) is a **shared secret** used for:

1. Encrypting Mirror payload fields on your server.
2. Verifying redirect `signature` query parameters (HMAC-SHA256 over canonical query string).
3. Verifying Pay merchant webhooks (`x-lc-pay-signature` — different canonicalization; see signing models doc).

**Never** expose `callbackSecret` in:

- Browser JavaScript or mobile app bundles
- Public git repositories or support tickets
- Client-side WooCommerce/WordPress theme files

Store in environment variables or a secrets manager. Rotate via product PATCH/PUT if compromised.

## Security best practices

1. **Fail closed** — reject missing or invalid redirect signatures; do not trust `LCG` or `status` alone.
2. **Double verification** — after signature check, call `verifyPurchase()` with `license` + buyer email before fulfillment.
3. **Constant-time compare** — `verifyCallbackSignature()` uses `timingSafeEqual`; keep this for custom implementations.
4. **HTTPS only** — thanks/cancel URLs and webhook endpoints must use TLS.
5. **Separate signing models** — Core API webhooks (`X-Webhook-Signature`), Pay webhooks (`x-lc-pay-signature`), and Mirror redirect HMAC use different rules. Do not reuse verification code across them without adaptation.
6. **Propagate upstream errors** — when your BFF wraps checkout preparation, surface `upstreamMessage` and preserve 4xx status codes.

## Install

**npmjs (recommended):**

```bash
npm install @licensechain/mirror-sdk
```

**GitHub Packages** (same package/version):

```bash
npm install @licensechain/mirror-sdk --registry=https://npm.pkg.github.com
```

Or add to `.npmrc` for the scope only:

```ini
@licensechain:registry=https://npm.pkg.github.com
```

Authenticate to GitHub Packages with a PAT that has `read:packages` (public packages may still require auth depending on org settings).

Package: [github.com/LicenseChain/LicenseChain-Mirror-SDK/pkgs](https://github.com/LicenseChain/LicenseChain-Mirror-SDK/pkgs/npm/mirror-sdk) · Source: [github.com/LicenseChain/LicenseChain-Mirror-SDK](https://github.com/LicenseChain/LicenseChain-Mirror-SDK)

## Usage (Node.js / TypeScript)

```ts
import {
  buildMirrorPayload,
  buildMirrorCheckoutUrl,
  verifyCallbackSignature,
  verifyPurchase
} from "@licensechain/mirror-sdk";

const { payloadBase64Url } = buildMirrorPayload({
  thanksPage: "https://seller.example.com/thanks",
  cancelUrl: "https://seller.example.com/cancel",
  callbackSecret: process.env.MIRROR_CALLBACK_SECRET!,
  token: "order_8f2a9f0c61",
  clientEmail: "buyer@example.com"
});

const checkoutUrl = buildMirrorCheckoutUrl(
  "https://pay.licensechain.app",
  "YOUR_PRODUCT_ID",
  payloadBase64Url
);

// Redirect customer to checkoutUrl

const callbackUrl = "https://seller.example.com/thanks?status=successful&LCG=LC-XXXX-XXXX&signature=...";
const isValid = verifyCallbackSignature(callbackUrl, process.env.MIRROR_CALLBACK_SECRET!);
if (!isValid) throw new Error("Invalid callback signature");

const validation = await verifyPurchase({
  apiBaseUrl: "https://pay.licensechain.app",
  license: "LC-XXXX-XXXX",
  email: "buyer@example.com"
});

if (!validation.verified) {
  throw new Error("Purchase not verified");
}
```

## Strict mode flow

0. **Seller backend:** Create order / validate listing; on failure return **4xx** and a clear message (e.g. unverified ad). Surface that message in the UI — see `docs/INTEGRATION.md`.
1. Build payload with `TOKEN` and encrypted `CLIENT_EMAIL`.
2. Redirect buyer to `https://pay.licensechain.app/checkout/{PRODUCT_ID}?payload=...`.
3. On return, verify callback signature server-side.
4. Use fail-closed logic: reject missing/invalid signature and do not trust URL data alone.
5. Call `POST /api/checkout/mirror/validate` with `license` and `email`.
6. Fulfill order only when response has `verified: true`.

### Checkout API response handling (before/after)

Your server route that prepares payload may call **your** API first. Do not only check `data.error`.

**Before:**

```ts
if (!res.ok) throw new Error(data.error || "Failed to prepare checkout");
```

**After:**

```ts
const body = await res.json() as { error?: string; upstreamMessage?: string };
if (!res.ok) {
  const msg =
    typeof body.upstreamMessage === "string" && body.upstreamMessage.trim() !== ""
      ? body.upstreamMessage.trim()
      : (body.error ?? "Failed to prepare checkout");
  throw new Error(msg);
}
```

## Pay Mirror API endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/checkout/mirror/validate` | Confirm `license` + `email` after redirect |
| POST | `/api/checkout/mirror/subscription/charge` | Charge Stripe subscription renewal (seller backend) |

Base URL: `https://pay.licensechain.app`

## Examples

- `examples/javascript/example.mjs`
- `examples/php/example.php`
- `examples/python/example.py`
- `examples/go/main.go`
- `examples/rust/main.rs`

## LicenseChain API (v1)

This SDK targets **LicenseChain Pay** for checkout validation. Core license HTTP semantics live in the API service:

- **Production base URL:** https://api.licensechain.app/v1
- **API reference:** [docs.licensechain.app](https://docs.licensechain.app/api-reference/)
- **Products CRUD:** `GET/POST/PATCH/DELETE /v1/products` (includes `callbackSecret` for Mirror/Pay webhooks)

## License

MIT

**Runtime:** Node.js **24.x** (patched **24.22.1+**).
