---
type: task
blocked_by: []
claimed_by:
assets: []
---

# CI Node matrix and packed-artifact smoke test

## Question

Surfaced by [Implement the createDex client](./036-client-api.md). The client declares `engines` `>=22.12`, and the dev machine runs Node 26. [Release workflow](./038-release-workflow.md) must run the checks on Node 22.12 and current LTS, run the packed-tarball smoke test (`tests/client/pack.test.ts`), and set `PKDEX_REQUIRE_DATA=1` so data-dependent tests fail instead of skipping. Fold this into 038 when 038 runs, and close this ticket there.

Done: covered by 038, or a separate workflow change that does the same.

## Answer

Closed by [Implement release and versioning](./038-release-workflow.md): the pack step prints tarball size, data zip size and file count to the job summary, and release.yml carries the Node matrix, packed smoke test and PKDEX_REQUIRE_DATA=1.
