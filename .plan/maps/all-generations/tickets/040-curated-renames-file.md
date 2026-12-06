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

Branch `t3/curated-renames-file-auto-mode-2`, wip `f8f0ff3` (+ this one). Base `wayfinder/all-generations-master` (`1cfd5d4`).

Done: `curated/renames.json` (653 entries), `curated/legacy-ids.json`, `scripts/pipeline/renames.ts`, build/layout/release wiring, docs. Since round 1: client ID guard blocked the six parenthesised ability IDs before the rename lookup (fixed `src/core.ts`, `src/entities.ts`, TSDoc, `api/`); false `renamesFile: null` fixture opt-out removed; gate tests; `manifests/build-manifest.json` updated from offline real build (only renames.json, manifest.json hashes differ). typecheck, 627 pass/11 skip (637/1 with real `data/`), fingerprint, docs:check, build:fixtures ok.

Decisions (auto): supersede 025's "first release curated file must be empty"; typo check in `release plan`; four split DLC game IDs unmapped; cosmetic formes -> base, hidden-power-X -> hidden-power; chain numbers -> root species (raw consumers only). Shell guard held one cleanup command; user answered Run it.

Audit: round 2 dispatched, last round counted = 2.
- gpt APPROVE 10, no problems.
- claude (haiku) APPROVE 8: minor "540 chain entries inert for client"; decline (raw-file consumers store them).
- gemini: no reply in ~25 min, cancelled (also round 1). Left: retry once with full brief (retry, not a round; diff file = `git diff 1cfd5d4..HEAD` minus curated data, manifests, .plan). Second failure: council seat-failure rule (child returns STOPPED).

Left: gemini retry, report to `assets/040-curated-renames-file-report.md`, `## Answer` here, delete this section, timing close, commit `[skip ci]` no co-author, push, PR against master branch.

Surface: "Fix client rename keys" (task, no blockers): client reads `renames[ns]` with `locationAreas`/`versionGroups`/`learnMethods`, table keys are dir names (`location-areas`).

Read first: this section, `git diff 1cfd5d4..HEAD --stat`.
