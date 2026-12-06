---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build held item coverage

## Question

Add `tables/held-item-coverage.json`, `heldItemCoverage` on `games.json`, the Colosseum and XD rows and notes, the new `heldItems` doc, the six held item checks, the one-status-per-group check and the Diamond and Pearl facts or goldens. Read [spec.md](../spec.md) section 8 and 12.3, and Appendix A section E.

## Handoff

Branch `t3/held-item-coverage-auto-mode`. Tag `wfm-all-generations-032-1796511338`. Audit round so far: 0. `bun install --frozen-lockfile` done. No `data/` here: build with `bun run scripts/index.ts --out <scratch>/data --manifests <scratch>/manifests --cache <scratch>/cache` (copy `manifests/` first; network works). Fixtures in `tests/fixtures/pipeline` hold all 53 games and all 5,448 rows, so tests can use them.

Done (WIP commit): `HELD_ITEM_COVERAGE` and `Game.heldItemCoverage` in `scripts/schema/world.ts`; `HeldItemSchema.rarity` is 1 to 100; `Game.heldItemCoverage`, `HeldItemCoverage` type and the rewritten `Forme.heldItems` doc in `src/records.ts`. Typecheck fails until `buildEncounters` sets the field.

Left, in order:
1. `tables/held-item-coverage.json`: `{games:[{game,status,source,reason?,notes?,added}]}`, 53 rows. present (24, source `pokeapi:pokemonitem`): gens 3 to 7 games plus colosseum (14 rows) and xd (21 rows), whose notes cite only PokeAPI (all rarity 100, wild or snagged not stated). absent (6, source `mechanics`): red, blue, yellow, red-japan, green-japan, blue-japan. not-in-sources (23, source `sources-checked`, reason required): the rest. Added `2026-12-05`.
2. `scripts/build/heldItems.ts`: table schema; `buildHeldItemCoverage` (checks 68 one row per game, 69 rows only in present games and every present has one, 70 absent iff the group's `mechanics.heldItems` is absent and the message names both files, one status per version group); row checks 71 (forme/item/game unique, rarity 1 to 100, sum per forme and game at most 100), 72 (drop or unresolved item fails, mapped items counted as report findings), 73 (rows on non-kept PokeAPI Pokémon pass only if the same item, game and rarity sit on a kept forme of the species; Minior's 24 rows are counted as report). Errors come through outputs named `*Findings`.
3. `scripts/build/species.ts`: sort `heldItems` by game order (version group order, then version id) then item ID; take `rawGames` as input; return `heldItemFindings`.
4. `scripts/build/encounters.ts`: take coverage input and set `heldItemCoverage` on each game. Wire a `held-items` step in `scripts/pipeline/steps.ts` (inputs `rawGames`, `formesBase`, `mechanicsTable`).
5. Tests (`tests/build/heldItems.test.ts`; Diamond and Pearl differ by 6 rows, Electirizer 50/5; counts 24/6/23, 5,448 rows, 452 Pokémon, 119 items); fix game fixtures in `tests/schema`, `tests/client/fixture.ts`, `tests/ids/cleanDataset.ts`; update goldens (`tests/golden/encounters.json` games, `formes.json` meowth-alola order, add electivire).
6. `bun run docs:schema`, `bun run api-report`, schema fingerprint (see `manifests/`), CONTEXT.md terms and the gap row already exist. Do not run `generate`.
7. Council audit, report to `assets/032-held-item-coverage-report.md`, resolution, push, PR to `wayfinder/all-generations-master`.

Read first: this section, spec sections 8, 12.3 and Appendix E in `spec.md`, `scripts/build/encounters.ts`, `scripts/build/species.ts` around line 370.
