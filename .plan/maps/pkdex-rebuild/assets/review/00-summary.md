# pkdex review, 2026-12-01

Five reviewers each wrote one notes file in this folder. This file lists the problems that more than one reviewer found, plus the ones I re-checked myself, in order of priority.

| File | Scope |
|---|---|
| 01-ingestion-core.md | scripts/index.ts, utils/, pokemon, moves, abilities, items, itemMap, learnsets, types |
| 02-ingestion-secondary.md | evolutions, locations, pokedex, sprites, supplement, tags |
| 03-data-accuracy.md | data/*.json checked against canonical facts and against each other |
| 04-packaging-api.md | package.json, CI, src/dex runtime API, distribution shape |
| 05-tests-docs.md | test suite and README accuracy |

## Re-checked by the main session
- The learnset GraphQL query has no paging (`scripts/utils/pokeapi.ts` `LEARNSET_SUPPLEMENT_QUERY`). PokeAPI caps a response at 100k rows, so per-game data stops at Drowzee (#96).
- `scripts/build/learnsets.ts:21-31` decodes `E` (egg) as `event`, `R` as `reminder`, and `D` (Dream World) as `form-change`. Bulbasaur's Amnesia egg move shows as `event`.
- Learnset move keys are Showdown ids (`acidspray`), but moves.json uses slugs (`acid-spray`).
- `scripts/build/supplement.ts:22` strips the `-ice` suffix, which affects Arceus, Silvally and Calyrex.
- The README Quick Start calls `Dex.load()`, which doesn't exist.
- `npm view pkdex` returns 404, so the package has never been published.

## Fix order
1. Learnsets: add paging, fix the method decoding, use one move-id format, and handle form learnsets.
2. Forme data: placeholder values, the 49 Z-A megas that copy their base species, the `-ice` suffix rule, and the "Erattic" typo.
3. Evolutions: drop the Bulbapedia scraper and use PokeAPI's `evolved_pokemon_form`. Map time_of_day, trade partner, party species and party type. Store slugs, not numeric ids.
4. Phase order: build evolutions before tags. Make phase 2 idempotent.
5. Sprites: stop writing a default URL for variants that don't exist (about 30k refs).
6. CI: run tests, push annotated tags with a PAT or start publish in the same workflow, and rebuild on PokeAPI changes too.
7. API and types: branded ids collapse to `never`, array filters AND instead of OR, and `engines` is wrong.
8. Distribution: per-entity static JSON on a CDN, plus a slim npm client with no runtime dependencies.
9. Docs and licensing: rewrite the README, add NOTICE and attribution (Bulbapedia is CC BY-NC-SA), and fix the LICENSE holder.
