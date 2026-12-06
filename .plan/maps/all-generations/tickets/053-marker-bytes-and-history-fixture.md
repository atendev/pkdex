---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Add marker bytes to the build report and the CI history fixture

## Question

Add the marker bytes to the build report and build the CI history fixture, including the `api/` freshness check. Split out of [Build the history core and type history](./026-history-core.md), which ran out of room after three threads. See its Answer and decision report for what shipped. Read [spec.md](../spec.md) sections 3, 4, 9.1, 10 and 12.

## Handoff

Branch `t3/marker-bytes-history-fixture`, SHA cf68a34 (child of wfm-all-generations-053-1796511338). Handoff 1, council round 0 (no audit yet).

**Done (committed `report:` WIP, 879 tests pass, tsc clean, `release fingerprint --check` current):**
- `scripts/pipeline/missingValues.ts`: `collectMissing(data)` and `renderMissingValues`: total, compact-JSON marker bytes, by code, counts per `kind.field` per group, every value listed. Wired into `BuildReport.missing` (`report.ts`) and set in `build.ts` after the gate. `markersIn` exported from `scripts/checks/history.ts`.
- `tests/history/fixture.ts` (`CI_FIXTURE_GROUPS`, `buildHistoryFixture()` full fixture build) and `tests/history/ciFixture.test.ts` (ten groups, history checks over written files, failing inputs, report bytes match files). `tests/pipeline/missingValues.test.ts`. `tests/release/ci.test.ts` pins the `ci.yml` api-report + `git diff --exit-code api/` step. The api freshness test already exists in `tests/client/api-report.test.ts`.

**Left, in order:**
1. Run the full three-seat council audit (claude, gemini, gpt) on the diff against `wayfinder/all-generations-master`, up to five rounds. Ticket has no Done-when. Judge against the Question and spec 3.1, 12.4, 12.5. Scope note: spec 12.5 coverage and mechanics `not-in-sources` cells and the large-files lists belong to ticket 034, not here. history-facts belongs to 052.
2. Write the decision report to `.plan/maps/all-generations/assets/053-marker-bytes-and-history-fixture-report.md`, no unslop.
3. `bun run release fingerprint --check` (no record shapes changed), `bun run build:fixtures` then MOVE `data/` away (guard blocks rm and find -delete; use `mv data <scratchpad>`). Never leave `data/` in the tree: it makes the real-build tests fail and clobbers `src/generated/encounters.ts` (git checkout it).
4. Timing close, resolution in this ticket file (delete this section), commit all with `[skip ci]`, push without force, open PR against `wayfinder/all-generations-master` if the repo uses PRs, return DONE.

Surface: 034 now only needs the not-in-sources cells and largest-file lists in the report.
