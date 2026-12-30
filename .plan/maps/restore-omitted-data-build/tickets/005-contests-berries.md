---
type: task
blocked_by: [002-loading-and-limits, 003-descriptions, 004-species-item-fields, 007-missing-items]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-30T08:56:15Z
---

# Ship contest values and berry values by game

## Question

The four contest blocks on a move, `contests.json` and `dex.contests`, `Item.berry` with growth and taste rows that name their games, the 33 Hyper berries, the Legends: Arceus farm (`dex.farmHarvests`). This is where the Kee and Maranga growth unit is handled: every growth row gives total `hours`.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md), [Later contest values and per-game berry values](../../restore-omitted-data/tickets/022-later-contest-berry-shape.md). Read their Answers. Do not reopen them.

## Tests

- Kee and Maranga: 96 hours in X and Y, 48 in Omega Ruby and Alpha Sapphire, 72 in Generation 7, markers in BDSP.
- PokeAPI `growth_time` times 4 equals the Generation 4 hours for 64 berries; the two exceptions are exactly 72, else the build fails.
- No `growthTime` or `maxHarvest` field exists.
- Rain Dance is `beauty` in Omega Ruby and Alpha Sapphire and `tough` in Ruby and Sapphire.
- A move in a combo list that lacks the same block fails the build.

## Done when

- [ ] Every table in ticket 022 ships, holes are markers, and the Kee and Maranga test passes.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-contest-berry-values-by-game-3`, last work commit `3e1e0de5`. `wayfinder-no-publish` is set. Run `bun install --frozen-lockfile` first in a new worktree.

Done: extractors and pages; PokeAPI queries; `buildContests`, `buildBerries`, `buildFarmHarvests`; `contests` and `berries` build steps; `contests.json` and `farm-harvests.json` outputs; 33 Hyper items in `added-items.json`; schemas, records, `dex.contests`, `dex.farmHarvests`, `docs/schema/`; Rain Dance and combo-list tests.

State: typecheck passes. 1785 tests pass, 19 fail: mostly no fixtures for the new pages and queries, plus `api-report` not run and the added-items test. Not checked whether Honey Tree and Underground failures predate this. The real pipeline has not run with the new steps.

Left, in order:
1. Fixtures (Bulbapedia pages, PokeAPI queries), run the build, then golden, schema fingerprint.
2. Hyper items' sell price of 10 (`zaSellPrice` on the pages); not wired.
3. pret checks (pokeplatinum contest and berry files, pokeemerald and pokefirered flavors).
4. Ticket tests: Kee and Maranga 96/48/72/markers, no `growthTime`/`maxHarvest`, growth-time check.
5. CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005, `bun run api-report`, `docs:check`.
6. Council audit, decision report in `assets/`.

Decisions so far: ORAS move pages come from the numbered `List of moves` table up to 621. `buildBerry` treats `growthXY` as meaning the Berry is in BDSP. Curry rarity comes from the `Berry` page table. 38 spellings merge into 36 Spectacular effects (ticket 022 says 39). `dex.contests.get()` returns the whole file, `undefined` on a view of a game with no system; `dex.farmHarvests` is empty outside `legends-arceus` (decided in auto mode). No council rounds used.

Read first: ticket 022, `scripts/build/berries.ts`, `contests.ts`.
