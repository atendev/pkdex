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

- [x] Every table in ticket 022 ships, holes are markers, and the Kee and Maranga test passes.
- [x] Tests above, type check and `bun run docs:check` pass

## Resolution

Contest values and Berry values ship by game: the four contest blocks, `contests.json` and `dex.contests`, `Item.berry`, the 33 Hyper Berries and `dex.farmHarvests`. The build checks Generation 3 and 4 values against pokeemerald and pokeplatinum. Decisions: [report](../assets/005-contests-berries-report.md).

The fixture build passes its gate. A real build still fails on five golden records, as it did before this ticket.
