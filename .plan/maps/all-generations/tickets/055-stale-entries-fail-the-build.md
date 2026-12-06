---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md, assets/055-stale-entries-fail-the-build-report.md]
---

# Fail the build on stale history-conflicts, presence-unknown and evolution-source-errors entries

## Question

[Build the history core and type history](./026-history-core.md) marks a `history-conflicts` entry as used only when its entity is absent, but no check fails a stale entry yet. Make the build fail when an entry in `history-conflicts.json`, `exceptions/presence-unknown.json` or the evolution source errors no longer applies, with a test for each file. See the 026 decision report for how entries are marked used. Read [spec.md](../spec.md) sections 4 and 12.

## Answer

Shipped. `scripts/checks/stale.ts` holds `STRICT_STALE` (file, check id, meaning, owning step output) and `checkStaleExceptions`, called last in `validate()` so every check that can use an entry has run. A stale entry in `history-conflicts.json` (`history:conflict-stale`), `presence-unknown.json` (`presence:exception-stale`) or `evolution-source-errors.json` (`evolution:source-error-stale`) is a build error. A file is judged only when the output of the step that uses it exists, so a partial run never calls an entry stale. The older exception files keep report-only staleness. The step-time stale line in `checkConflicts` is gone. `CONTRIBUTING.md` says the three files fail the build.

Tests: `tests/gate/stale.test.ts` covers each of the three files, partial runs, the report-only files and an absent file; `tests/gate/pipeline.test.ts` drives `runBuild` for `presence-unknown`. Fixture builds enforce strictness and pass with no stale strict entries. Council: claude 8, gemini 8, gpt 9 after three dispatches. Decision report: [055 report](../assets/055-stale-entries-fail-the-build-report.md).

`evolution-source-errors.json` does not exist yet. The evolutions ticket must load it through `loadExceptions` and call `allows` per row; its `evolutions` output then makes the check live.

Timing: wall 16m, active 15m, user 53s, wait 0s, blocked 0s | setup 41s, implement 8m, audit 7m (3 rounds), gate 37s | tools 93 (6 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 152k | cost $2.63 sonnet-5-5 + $0.02 haiku-5-5
