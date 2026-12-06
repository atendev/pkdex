---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Fail the build on stale history-conflicts, presence-unknown and evolution-source-errors entries

## Question

[Build the history core and type history](./026-history-core.md) marks a `history-conflicts` entry as used only when its entity is absent, but no check fails a stale entry yet. Make the build fail when an entry in `history-conflicts.json`, `exceptions/presence-unknown.json` or the evolution source errors no longer applies, with a test for each file. See the 026 decision report for how entries are marked used. Read [spec.md](../spec.md) sections 4 and 12.

## Handoff

Branch `t3/stale-entries-fail-build`, work SHA 27dc10a (slice 1 is 57eb74b). Tag `wfm-all-generations-055-1796511338`. Last audit round: 1 (next dispatch is round 2).

Done:
- `scripts/checks/stale.ts`: `STRICT_STALE` (file, check id, meaning, owning output) and `checkStaleExceptions(sets, data)`. Called last in `validate()` in `scripts/checks/gate.ts`. Judges a file only when its owning step output exists (`history`, `presence`, `evolutions`).
- Removed the step-time stale line from `checkConflicts` (`scripts/history/conflicts.ts`); `build.ts` skips strict files in the report-only list.
- Tests: `tests/gate/stale.test.ts` (each of three files, partial run, older files report-only), runBuild test in `tests/gate/pipeline.test.ts`, compare/sources tests now add `checkStaleExceptions`. CONTRIBUTING.md sentence added.
- Verified before the last fix: `tsc` clean, `bun test tests` 867 pass 0 fail, `build:fixtures` passes with no stale strict entries, `release fingerprint --check` current. After the last fix, `tsc` clean and `tests/gate tests/history tests/presence tests/pipeline` pass; rerun the full suite.

Round 1: claude 7 DISAPPROVE (blocking: the check ran even when the owning step did not; fixed in 27dc10a), gemini 8 APPROVE (minor: no runBuild test; fixed), gpt 8 APPROVE (minor: "used" tests call `allows` by hand; declined, the build and fixture run cover the real marking).

Left, in order:
1. Round 2 council, full three seats (claude haiku, gemini, gpt via delegate_task; call `orchestrator_capabilities` once). Give each the diff `git diff HEAD~1` (27dc10a) and its ledger rows.
2. If APPROVE: run the full `bun test tests`, `tsc`, `bun run build:fixtures` (then restore `src/generated` with git checkout and delete `data/`; the shell guard holds the delete, so ask and use ` # jev-approved`), `bun run release fingerprint --check`.
3. Write the decision report `.plan/maps/all-generations/assets/055-stale-entries-fail-the-build-report.md`, run the Timing close, record the resolution in the ticket (delete this section), commit with `[skip ci]`, push, open a PR against `wayfinder/all-generations-master`, and return DONE.

Decision to report: fixture builds enforce strictness (they pass with no stale strict entries). The `evolution-source-errors.json` file does not exist yet; ticket 031 must load it through `loadExceptions` and call `allows` per row, and its `evolutions` output makes the check live.

Read first: `scripts/checks/stale.ts`, `scripts/checks/gate.ts` end of `validate`, `tests/gate/stale.test.ts`.
