# Maintenance

Usage guides focus on contracts and examples. Implementation audits, release receipts and generated inventories live here or in version-controlled records.

- [Release workflow](../guide/releasing.md) · [Release status](../release-status.md)
- [Current checklist](../guide/gaps.md) · [Migration](../guide/migration.md)
- [Entry coverage](../guide/demo-coverage.md) · [Method inventory](../guide/method-coverage.md)
- [Historical records](./history.md)

## Checks

`npm run verify` checks source/types, examples, both documentation locales, media, browsers and isolated package installs. `algorithms:check` rejects external computation imports; core builds inspect the module graph and package checks enforce zero runtime dependencies.

Screenshots are real browser output. Source changes require `npm run docs:screenshots`; `media:check` verifies hashes, dimensions, links and source fingerprints.
