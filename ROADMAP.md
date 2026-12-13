# LicenseChain Mirror SDK — Roadmap

## Status

- Last reviewed: 2026-12-12
- Package `@licensechain/mirror-sdk@1.0.2` is **public on npmjs** (`latest`); builds, typechecks, and passes unit tests; Node **24.22.1** pin; GitHub Packages publish on release remains available.

## Current

- Consumed by Pay / WooCommerce checkout mirror payload flows.
- SECURITY.md + hygiene updates shipped with **v1.0.2**.
- **Done 2026-12-10:** Added Node `node:test` unit test suite (`test/mirror-sdk.test.js`) covering base64url payload encode/decode round-trip, AES-256-GCM `clientEmail` encryption/decryption, checkout URL encoding, deterministic HMAC-SHA256 callback signature verification, and `verifyPurchase` HTTP contract, wired into `.github/workflows/ci.yml` on Node `24.22.1`.
- **Done 2026-12-12:** Added `.github/workflows/publish-npm.yml` (release + `workflow_dispatch`) mirroring NodeJS SDK public publish.
- **Done 2026-12-12:** Published `@licensechain/mirror-sdk@1.0.2` to public npmjs; refreshed repo `NPM_TOKEN` (granular, bypass-2FA, all packages, 90d) on Mirror + NodeJS + JavaScript SDK repos.

## Next

- Keep payload schema aligned with Pay mirror endpoints documented at [docs.licensechain.app](https://docs.licensechain.app).
- Confirm npm + GitHub Packages publish credentials stay rotated and scoped; prefer stage-only tokens + `npm stage publish` before the Jan 2027 bypass-token cutover.
- Remove or leave deprecated the temporary `0.0.0-stage` placeholder once consumers no longer resolve it.

## Non-goals

- Rewriting the documentation kit or expanding the SDK surface without a Pay contract change.
- Cloudflare or hosting work (out of scope for this package).
