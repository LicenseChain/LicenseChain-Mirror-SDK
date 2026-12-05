# LicenseChain Mirror SDK — Roadmap

## Status

- Last reviewed: 2026-12-05
- Package `@licensechain/mirror-sdk@1.0.2` builds and typechecks; Node **24.22.1** pin; GitHub Packages publish green on `v1.0.2`.

## Current

- Consumed by Pay / WooCommerce checkout mirror payload flows.
- SECURITY.md + hygiene updates shipped with **v1.0.2**.

## Next

- Keep payload schema aligned with Pay mirror endpoints documented at [docs.licensechain.app](https://docs.licensechain.app).
- Add a minimal unit test for encode/decode round-trip when the next schema change lands.
- Confirm npm + GitHub Packages publish credentials stay rotated and scoped.

## Non-goals

- Rewriting the documentation kit or expanding the SDK surface without a Pay contract change.
- Cloudflare or hosting work (out of scope for this package).
