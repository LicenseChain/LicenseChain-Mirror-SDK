# LicenseChain Mirror SDK — Roadmap

## Current

- Package `@licensechain/mirror-sdk@1.0.1` builds and typechecks with TypeScript.
- Consumed by Pay / WooCommerce checkout mirror payload flows.

## Next

- Keep payload schema aligned with Pay mirror endpoints documented at [docs.licensechain.app](https://docs.licensechain.app).
- Add a minimal unit test for encode/decode round-trip when the next schema change lands.
- Confirm npm + GitHub Packages publish credentials stay rotated and scoped.

## Non-goals

- Rewriting the documentation kit or expanding the SDK surface without a Pay contract change.
