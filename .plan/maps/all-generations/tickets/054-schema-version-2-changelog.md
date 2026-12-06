---
type: task
blocked_by: [026-history-core, 052-derived-overlay-schemas-and-history-facts, 053-marker-bytes-and-history-fixture]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md, assets/054-schema-version-2-changelog-report.md]
---

# Move schemaVersion to 2 with the Breaking (schema) changelog heading

## Question

Move `schemaVersion` to 2 and make the changelog carry the "Breaking (schema)" heading for the history shape. Split out of [Build the history core and type history](./026-history-core.md), which ran out of room after three threads. See its Answer and decision report for what shipped. Read [spec.md](../spec.md) sections 3, 4, 9.1, 10 and 12.

## Answer

`SCHEMA_VERSION` is 2 in `scripts/pipeline/build.ts` and `src/generated/version.ts`, and the schema fingerprint and API report follow. Unreleased already had a `### Breaking (schema)` heading from the rename work, so the next release would have failed the rule "Breaking (schema) but schemaVersion did not go up". It now holds three more bullets: the `schemaVersion` move (an old client rejects the data, no history flag in `meta.json`), `history` on forme, species, move, ability, item and type files with the `{ missing, note }` marker, and `presence/{versionGroup}.json` plus `lastGeneration` on `???`. The README custom-source example returns 2. `tests/release/schemaVersion.test.ts` pins the agreement, the changelog bullet and the release rule. The package minor bump stays with release tooling (`decideBump` gives `0.2.0` from `0.1.11`).

Council: APPROVE in round 1 (claude 8, gemini 8, gpt 9), 0 minor problems declined (four fixed or rebutted). 914 tests pass plus the new file. Full report: [054 decision report](../assets/054-schema-version-2-changelog-report.md).

Timing: wall 5m, active 4m, user 0s, wait 50s, blocked 0s | implement 2m, audit 2m (1 round) | tools 51 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 120k | cost $1.25 sonnet-5-5 + $0.01 haiku-5-5
