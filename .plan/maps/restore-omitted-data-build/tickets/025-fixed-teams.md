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

Branch `t3/fixed-facility-teams-pyramid-auto`, the `wip:` commit holding this note. No council round yet.

**Done (pool files, verified on live data, type check clean):** Leon's five pools (39 sets, three recorded EV conflicts), rental teams, `pyramidItems` checked against pret. Schema and record types for them.

**Left, in order:**
1. Pool leftovers: fixtures (`bun run test` fails with "Battle Pyramid was not read"; also needs `battle_pyramid.c` items in the pret fixture), tests.
2. Trainer side: `picks`, `leads`, `edition`, `nature`, `friendship`, `when.course|tournament|floors` (values as rows in `tables/trainer-conditions.json`), `condition.eReaderCards`.
3. Trainer Hill and Tower rows are skipped as "no game stated" (40 and 62). Add games; read floors from `trainerdiv`; join pret per ticket 034.
4. World Tournament: now 178 separate battles with no `when`; 25/50 levels dropped on Driftveil/Mix. Character pages state picks ("uses three ... Single Battles, four ...") and leads ("always leads with {{p|X}}"), which the extractor does not read yet.
5. Docs: schema pages, CHANGELOG, NOTICE, LICENSE-DATA, limitations, CONTEXT if needed. ADR 0005 already covers pret.

**Decisions:** none new beyond ticket 034. Leon's rank and picks prose is in `tables/battle-facilities.json`.

**Local aids:** `.cache/sources` in this worktree is filled, so `bun run build --offline --out <dir> --manifests <copy of manifests>` takes about a minute. Golden records fail on live data; to write output, temporarily make `goldenDir` undefined in `scripts/pipeline/build.ts` (never commit that).

**Read first:** `.plan/maps/restore-omitted-data/tickets/034-fixed-teams-shape.md`, `scripts/build/trainerBattles.ts`, `scripts/history/bulbapediaTrainers.ts`.
