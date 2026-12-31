---
type: task
blocked_by: [023-trainers-datamine, 024-facility-pools]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T08:31:00Z
---

# Ship fixed facility teams and Pyramid items

## Question

Leon's rosters, rental teams and Pyramid items in the pool files; World Tournament lists and the 14 Japanese tower rows as trainer battles with `edition`.

Implements: [How fixed facility teams ship](../../restore-omitted-data/tickets/034-fixed-teams-shape.md). Read their Answers. Do not reopen them.

## Tests

- A list of one known opponent is a trainer battle; a shared list is a pool.
- The new `when` keys are in the condition table.

## Done when

- [ ] Each list in ticket 034 ships once, in the shape its border rule gives.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/fixed-facility-teams-pyramid-auto-2`, the latest `wip:` commit. No council round yet.

**Done (type check clean):** pool side; trainer records and schema; floors, `picks`, `leads`, shiny stars read; course, edition, e-Reader and tournament tables; modes and tournaments gathered into one battle; pret tower join (`scripts/history/pretTowers.ts`, `scripts/build/towerValues.ts`); trainer IDs before the pret join.

**Left, in order:**
1. A live build with the golden check off fails validation with 2 errors. Read them in the report. Then update `tables/trainer-ids.json`, since shiny and pret changes came after it (add what the build names; drop only unused `pokemon-world-tournament-*` entries, never released).
2. Verify Hill and Tower output, `pret-tower-rows` findings, `value dropped: leading` findings.
3. `bun run test` has 17 failures, at least the pret fixture (needs Pyramid items, tower files) and "Battle Pyramid was not read". Fix fixtures; add tests for the extractor, `gatherModes`, `joinTowers`; new `when` keys in the condition table.
4. Docs: schema pages, CHANGELOG, NOTICE, LICENSE-DATA, limitations (World Championships lists carry no `tournament`), `trainer-conflicts` untouched, ADR 0005 already covers pret.

**Decisions:** none new beyond ticket 034. Tower held-item conflicts are in `exceptions/history-conflicts.json`, as it says.

**Local aids:** `.cache/sources` in `t3-0821d24d-bd5c444885ba4e0a` is filled. Golden records fail on live data: make `goldenDir` undefined in `scripts/pipeline/build.ts` for a run, never commit that. Build with `--out <dir> --manifests <copy of manifests>`.

**Read first:** ticket 034, `scripts/build/trainerBattles.ts`, `scripts/build/towerValues.ts`.
