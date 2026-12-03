# Release workflow

Current plan: **0.1.5**, previous release: **0.1.4**.

1. Plan the version and update package metadata, README, changelog and migration notes.
2. Complete the scoped work and evidence in `.release/plan.json`, then mark it ready.
3. Run `npm run verify` and `npm run release:check -- --complete`.
4. Check the local Git identity, commit and push. Publish after CI passes.
5. Verify an install from the official npm registry, tag the release source and record receipts.

Increment once per release. Minor and patch use base 100: `0.1.99 → 0.2.0`, `0.99.99 → 1.0.0`. Authentication retries do not increment the version.

CI deploys documentation from master after validation. `deployment.json` identifies its source commit; documentation receipts may advance without changing the npm tag.

After publishing, run `npm run release:verify` (or pass the release source SHA explicitly). It installs from the official registry and checks the default English README, bilingual files, zero runtime dependencies and computation samples.
