---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Fix the bump detector for history

## Question

Fix the bump detector blind spots before any history lands: fingerprint every interface reachable from a docs `PAGES` root, expand aliases and literal unions one level, treat a field type that gains `Missing` as retyped and so breaking, diff the API report as a multiset of lines, fold `presence/*.json` into one path pattern with rosters read as `presence` IDs, and prepare `history:keys`. Each fix has a unit test. Add the `api-report` plus `git diff --exit-code api/` step to the docs CI job. Read [spec.md](../spec.md) section 12.4 and 12.5, and [Decide validation and release checks for history](./012-validation-and-release-checks.md).

## Handoff

Branch `t3/fix-bump-detector-history-auto`, work at `eb6e4c3` (wip). Handed off for context. No audit round run yet (next is round 1).

Done: `fingerprintRecords` in `scripts/release/diff.ts` (PAGES-reachable interfaces, following aliases, plus any with `@source`); new `scripts/release/types.ts` (one-level alias expansion, widened/narrowed/retyped, gaining `Missing` is retyped); `parseAliases` in `scripts/docs/records.ts`; per-file multiset `diffApi`; `scripts/checks/history.ts` (`history:keys`) wired into `gate.ts`; docs CI job API report step; fingerprint regenerated; tests in `tests/release/fingerprint.test.ts` and `tests/gate/history.test.ts`.

Verified: typecheck, release tests, `api-report` (no diff), `fingerprint --check`. Full suite 600 pass, 11 skip, 1 fail.

Left, in order:
1. Check the failure `runBuild > a second run is byte-identical, manifests included`: not yet known whether it fails on `f9cafdf` or comes from this change.
2. Run `docs:check` after `bunx tsc -p tsconfig.build.json` (it failed only for missing `dist/`).
3. Council audit, decision report at `assets/022-bump-detector-fixes-report.md`, timing close, `## Answer`, push, PR against `wayfinder/all-generations-master`, `[skip ci]` in commits.

Decisions to report:
- `presence/*.json` already folded and read as `presence` IDs; only tests added.
- Aliases imported from `src/generated/` are not expanded: data-derived, already in the API report, and expanding would force a `schemaVersion` bump on data drift.
- Primitive aliases render as `SpeciesId<string>`, so swapping ID types stays breaking.
- Widening is additive only when literal or object variants join a union of such variants.
- `v0.1.0` has no build manifest, so no baseline sees the new fingerprint format.

Read first: this ticket, spec.md 12.4, the files above.

Push blocked: GitHub rejected it because the OAuth token lacks `workflow` scope for `.github/workflows/ci.yml`. The commits are local only. The user must grant the scope or push; do not work around it.
