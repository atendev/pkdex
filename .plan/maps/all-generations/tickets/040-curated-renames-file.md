---
type: task
blocked_by: [035-release-checklist]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the curated renames file

## Question

`data/renames.json` ships empty and no 0.1.x ID is mapped, which [Prepare the release checklist](./035-release-checklist.md) now says in the changelog and README. Build the curated file that feeds it with the 0.1.x entity IDs that changed, so the client can follow them. The rules for the file are in [Renames table timing](../../pkdex-rebuild/tickets/025-renames-table-timing.md). Do not run `release.yml` or publish.

## Handoff

Branch `t3/curated-renames-file-auto-mode`, wip commit `9065062` (+ this one).

Done: `curated/renames.json` (653 entries), `curated/legacy-ids.json`, `scripts/pipeline/renames.ts`, wired into layout, build, release plan; tests; README, CHANGELOG, CONTRIBUTING. `bun install` done; typecheck clean, 625 tests pass, `release fingerprint --check` current, `build:fixtures` ok (`data/` removed after).

Decisions (auto): supersede 025's "first release curated file must be empty"; typo check runs in `release plan` against 0.1.x IDs + baseline; fixtures set `renamesFile: null`; four split DLC game IDs unmapped; cosmetic formes -> base, hidden-power-X -> hidden-power; chain numbers -> root species (raw consumers only).

Audit round 1 (full council, brief in `.cache/audit-brief.md`):
- gpt DISAPPROVE 7: minor, field is `added` not `date`. Rebut: pkdex-rebuild spec.md:1005 "date added" in the 12.4 format, whose field is `added` (spec 12.4, exceptions.ts).
- claude (haiku) APPROVE 8: minor: same `added` point (rebut); committed-file test relies on manifests/ids.json, not regenerated (consider declining: needs full network build); real curated path through runBuild untested (add a build.test case with a temp curated file).
- gemini: still running after 20+ min, cancelled. No verdict.

Left: triage fixes, audit from round 2, report to `assets/040-curated-renames-file-report.md`, `## Answer` here, timing close, push, PR against `wayfinder/all-generations-master`, all commits `[skip ci]`, no co-author line.

Surface: "Fix client rename keys" (task, no blockers): `resolveId` reads `renames[ns]`, ns `locationAreas` (maybe learnMethods, versionGroups) but table keys are dir names `location-areas`.

Read first: this section, `scripts/pipeline/renames.ts`, `git diff wayfinder/all-generations-master --stat`.
