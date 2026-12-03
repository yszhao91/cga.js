# Contributing

Current release plan: **0.1.4**. Read [AGENTS.md](AGENTS.md), `.release/plan.json` and the [release workflow](docs/guide/releasing.md) before editing.

1. Plan the release version and synchronize package metadata and documentation.
2. Implement changes with input, ownership, numerical limits and meaningful checks.
3. Update examples and evidence; mark the scoped checklist ready.
4. Run `npm run verify` and `npm run release:check -- --complete`.
5. Check the repository Git identity, commit, push and verify CI before publishing.

Core algorithms must be internal TypeScript, with zero runtime dependencies. Preserve licenses for ports. Rendering adapters and development tools remain separate.

Keep the **full README** in English and Chinese. Keep VitePress usage guides focused and paired under `/guide/` and `/zh/guide/`; maintenance histories and generated inventories stay out of primary navigation. Demo copy is English-first with Chinese translations; URLs retain stable scene IDs.

Add a runnable case for each public entry. The displayed code must execute the same calculation. Regenerate coverage using `demos:check -- --write` and `api:check -- --write`; method tags do not prove complete execution coverage.

After changing computation or demo sources, run `npm run docs:screenshots`. `media:check` verifies real image hashes and source fingerprints. `docs:check` checks bilingual content, complete README media and navigation. Browser checks exercise language switching, parameters and legacy URLs.

Versions increment once per release with base-100 minor/patch carry. Authentication retries and record-only commits do not consume versions. Publish receipts belong in `.release/history`.
