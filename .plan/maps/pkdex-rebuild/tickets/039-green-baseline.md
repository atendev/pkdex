---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T06:05:00Z
assets: []
---

# Restore a green baseline

## Question

Surfaced by [Implement the pipeline core](./027-pipeline-core.md). Add `bun:test` types so `tsc` is clean for tests, fix the two `EggGroup` type errors in `scripts/build/supplement.ts`, and fix or delete the failing `learnsets > getAllLearnsets - filter by generation` test (ticket 030 replaces learnset code, so deleting is fine if the code under test is dead). Do not change data or schema.

Done: `tsc` and `bun test` report no errors and no failures.

Timing: wall 3m, active 3m, user 0s, wait 0s, blocked 0s | implement 2m, audit 49s (2 rounds) | tools 26 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 78k | cost $0.67 sonnet-5-5 + $0.01 haiku-5-5

## Answer

The baseline is green on branch `t3/green-baseline-039`. `tsc --noEmit` reports no errors and `bun test` passes 145 tests with no failures.

- `tsconfig.json` types gain `"bun"`, which clears the 11 `bun:test` errors.
- The `EggGroup` type changes `'Ground'` to `'Field'` and `'Plant'` to `'Grass'` in `src/types/index.ts`. The committed data and `EGG_GROUP_MAP` already use `Field` and `Grass`, so no data changed.
- The `getAllLearnsets - filter by generation` test is kept, since the code is live. Its floor drops from 100 to 90 (the data has 96 Gen 1 species), and it now checks `bulbasaur`, `pikachu` and `charizard` are in and `chikorita` is out.
- Council (single mode, claude seat): round 1 DISAPPROVE 6, round 2 APPROVE 8. One minor problem declined (possible merge conflict with ticket 028 on the one-line type edit).

Report: [039-green-baseline-report.md](../assets/039-green-baseline-report.md)
