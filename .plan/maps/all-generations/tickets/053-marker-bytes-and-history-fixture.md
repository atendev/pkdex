---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Add marker bytes to the build report and the CI history fixture

## Question

Add the marker bytes to the build report and build the CI history fixture, including the `api/` freshness check. Split out of [Build the history core and type history](./026-history-core.md), which ran out of room after three threads. See its Answer and decision report for what shipped. Read [spec.md](../spec.md) sections 3, 4, 9.1, 10 and 12.

## Answer

Marker bytes and per-field counts now live in `BuildReport.missing` (`collectMissing` and `renderMissingValues` in `scripts/pipeline/missingValues.ts`). Bytes are the compact JSON of each marker object. Counts are per code and per `kind.field` (first path segment), with every value listed. The section reports only; nothing gates on it. The CI history fixture is `tests/history/fixture.ts` (ten groups, one full build through the real steps and gate). `tests/history/ciFixture.test.ts` checks the gate passes and four failing inputs (`history:markers`, `history:keys`, `history:canonical`, `history:order`) fail through `validate()`. `tests/release/ci.test.ts` pins the `api/` freshness step order and that no CI job runs a live build. 034 owns the `not-in-sources` and mechanics cells and the largest-files list. The trimmed fixture holds zero markers, so a later ticket that adds markers should tighten the fixture test from a floor to an equality.

Council: APPROVE in round 5 (claude 8, gemini 9, gpt 9), 4 minor problems declined. 878 tests pass. Full report: [053 decision report](../assets/053-marker-bytes-and-history-fixture-report.md).

Timing: wall 25m, active 21m, user 0s, wait 3m, blocked 0s | setup 32s, implement 9m, audit 10m (4 rounds), fix 1m, gate 2m | tools 152 (15 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 163k | cost $4.30 sonnet-5-5 + $0.03 haiku-5-5
