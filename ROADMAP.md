# LicenseChain Mirror SDK — Roadmap

## Status

- Last reviewed: 2026-12-12
- Package `@licensechain/mirror-sdk@1.0.2` builds, typechecks, and passes unit tests; Node **24.22.1** pin; GitHub Packages publish on release green; **public npmjs publish still blocked** until `NPM_TOKEN` is set on this repo (present on NodeJS/JS SDK repos; local workstation token is expired).

## Current

- Consumed by Pay / WooCommerce checkout mirror payload flows.
- SECURITY.md + hygiene updates shipped with **v1.0.2**.
- **Done 2026-12-10:** Added Node `node:test` unit test suite (`test/mirror-sdk.test.js`) covering base64url payload encode/decode round-trip, AES-256-GCM `clientEmail` encryption/decryption, checkout URL encoding, deterministic HMAC-SHA256 callback signature verification, and `verifyPurchase` HTTP contract, wired into `.github/workflows/ci.yml` on Node `24.22.1`.
- **Done 2026-12-12:** Added `.github/workflows/publish-npm.yml` (release + `workflow_dispatch`) mirroring NodeJS SDK public publish; README already documents npmjs as recommended install path.

## Next

- Set repo secret `NPM_TOKEN` (same npm automation token as `LicenseChain-NodeJS-SDK` / `LicenseChain-JavaScript-SDK`) and run **Publish npmjs** for `v1.0.2` (or cut `v1.0.3` if 1.0.2 was never on npmjs).
- Keep payload schema aligned with Pay mirror endpoints documented at [docs.licensechain.app](https://docs.licensechain.app).
- Confirm npm + GitHub Packages publish credentials stay rotated and scoped.

## Non-goals

- Rewriting the documentation kit or expanding the SDK surface without a Pay contract change.
- Cloudflare or hosting work (out of scope for this package).
