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

Branch `t3/ship-contest-berry-values-by-game-1`, last work commit `d85f92ed`. `wayfinder-no-publish` is set. Run `bun install --frozen-lockfile` first in a new worktree.

Done: all extractors; `bulbapediaBerryPages.ts` page entries; getters in `bulbapedia.ts`; `scripts/build/berries.ts` and `contests.ts`; `tables/spectacular-effects.json`, `berry-yield-corrections.json`. On the real pages the counts match ticket 022 (growth, taste, curry 53, donut 66, 13 mutations, 621 moves, 189 combo pairs, 14 blank jam).

State: typecheck passes. 15 tests fail; the new pages have no fixtures. Not checked whether the Honey Tree and Underground failures predate this.

Left, in order:
1. PokeAPI queries (contest types, effects, combos, move contest fields, berries), pret checks (pokeplatinum contest and berry files, pokeemerald and pokefirered flavors).
2. Hyper berry items (names and sell price are read from the pages), type-name map, Super Contest Show effect rows with pkdex labels.
3. Records, schema, items/moves transform, `contests.json`, `farm-harvests.json`, `dex.contests`, `dex.farmHarvests`, combo-list check, ticket tests (Rain Dance, Kee and Maranga).
4. Fixtures, golden, schema fingerprint, docs:schema, CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005, `bun run api-report`.
5. Council audit, decision report in `assets/`.

Decisions so far: ORAS move pages come from the numbered `List of moves` table up to 621. `buildBerry` treats `growthXY` as meaning the Berry is in BDSP. Curry rarity comes from the `Berry` page table. The page spellings are 38 after stripping wiki comments (ticket 022 says 39), merged into 36 effects. No council rounds used.

Read first: ticket 022, `bulbapediaBerryPages.ts`, `scripts/build/berries.ts`.
