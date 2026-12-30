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

Branch `t3/ship-contest-berry-values-by-game-5` (the work commit is the parent of this note's commit). `wayfinder-no-publish` is set. New worktree: `bun install --frozen-lockfile`, and copy `.cache/sources` from this worktree (`t3-8b26c036-26d98e2b2d1b631d`).

Done since the last note: real and fixture builds pass; Hyper sell price of 10 wired; schema fixes (farm min 0, decimal X/Y care values, markers inside `Item.berry`, null Kee and Maranga size); Hyper sprite gaps; fixtures trimmed; golden rewritten with `--fixtures --write` (never plain `--write`).

State: 1884 tests pass, 8 fail: added-items test, two golden tests, sprite-URL commit (meta fixture was reverted to the old one; check), `api-report` not run, Bulbapedia page-list test, determinism, "filling regions".

Left, in order:
1. Fix the 8 failures; typecheck; `bun run docs:check`; check `manifests/` diff.
2. pret check (ticket 022): read `pokeemerald` `src/berry.c` and add `pokeplatinum` (pin `e57ce1b02786345c7f8f21adde44befb5820a96d`; `res/items/data/*_berry.json` `berryData`, `res/moves/*/data.json` `contest`). Compared by hand today: all 43 Gen 3 flavors, hours, yields and all 64 Gen 4 flavors, hours, drain agree; Gen 4 max yield is 5 x `baseYield`. `pokefirered` `src/berry.c` showed no stat table, check where it is. Contest effect: require the constant-to-PokeAPI-id relation to be one to one. Clones are in `.cache/pret-look/` (blobless: don't `git grep` them).
3. Ticket tests: Kee and Maranga 96/48/72/markers (the data shows these), no `growthTime`/`maxHarvest`, growth-time check.
4. CHANGELOG, NOTICE, LICENSE-DATA, limitations, ADR 0005, `bun run api-report`.
5. Council audit (no rounds used), decision report in `assets/`.

Decisions so far: ORAS move pages come from the numbered `List of moves` table up to 621. `buildBerry` treats `growthXY` as meaning the Berry is in BDSP. Curry rarity comes from the `Berry` page table. 38 spellings merge into 36 Spectacular effects (ticket 022 says 39). `dex.contests.get()` returns the whole file, `undefined` on a view of a game with no system; `dex.farmHarvests` is empty outside `legends-arceus` (decided in auto mode). A Berry with no PokeAPI size or firmness omits the field (auto mode).

Read first: ticket 022, `scripts/build/berries.ts`.
