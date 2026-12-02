---
type: task
blocked_by: []
claimed_by:
claimed_at:
assets: []
---

# Restore a green baseline

## Question

Surfaced by [Implement the pipeline core](./027-pipeline-core.md). Add `bun:test` types so `tsc` is clean for tests, fix the two `EggGroup` type errors in `scripts/build/supplement.ts`, and fix or delete the failing `learnsets > getAllLearnsets - filter by generation` test (ticket 030 replaces learnset code, so deleting is fine if the code under test is dead). Do not change data or schema.

Done: `tsc` and `bun test` report no errors and no failures.
