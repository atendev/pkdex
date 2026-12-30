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

Branch `t3/ship-contest-berry-values-by-game`, last work commit: the `wip:` before this note. `.plan/.../wayfinder-no-publish` marker is set.

Done (pure functions with tests, typecheck passes): `scripts/history/bulbapediaBerries.ts` (berry page, curry table, farm), `bulbapediaContests.ts` (Super Contest Show: 512 moves, 17 rows; ORAS `MoveInfobox` block), `scripts/build/berries.ts` (growth, taste, curry, donut, mutations, PokeAPI growth-time check), `RawBerry`.

Left, in order:
1. Spectacular combo extractor (`Contest combination`, section Contest Spectaculars, about line 815, `{{contest-combo|...}}`), berry size/eReader pages.
2. `BULBAPEDIA_PAGES` entries (`titles` + `extractMembers` for berry and move pages; ORAS pages need `gameText: true`) and `Bulbapedia` getters.
3. PokeAPI queries (contest types, effects, combos, move contest fields, berries); pret checks (pokeplatinum contest and berry files, pokeemerald and pokefirered flavors).
4. `tables/berry-yield-corrections.json` (oran-berry, wiki-berry: 2-5), Hyper berry table, spectacular effect table, type-name map.
5. Records, schema, items/moves transform, `contests.json`, `farm-harvests.json`, `dex.contests`, `dex.farmHarvests`, combo-list check.
6. Fixtures, golden, schema fingerprint, docs:schema, CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005.
7. Council audit, decision report in `assets/`.

Decisions so far: none beyond ticket 022. `buildBerry` treats `growthXY` as meaning the Berry is in BDSP. Curry should come from the `Berry` page table (`extractCurryTable`), not the per-page rarity.

Read first: ticket 022, `scripts/history/bulbapediaSource.ts`, the three new modules. `.cache/sources` was copied from the main checkout (gitignored). Fetch wiki pages with `createRequester()` from `bulbapediaSource.ts`. No council rounds used.
