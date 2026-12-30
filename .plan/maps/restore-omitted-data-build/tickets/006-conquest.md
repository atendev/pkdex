---
type: task
blocked_by: [002-loading-and-limits, 004-species-item-fields]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-30T08:56:15Z
---

# Ship Pokémon Conquest data

## Question

`data/conquest/` and `dex.conquest`, outside version groups and history.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md). Read their Answers. Do not reopen them.

## Tests

- 200 species, 201 warriors, 123 moves, 98 abilities (60 Conquest-only), 38 episodes.
- A Conquest-only ability gets no ordinary ability record.
- No ordinary call reads the folder.

## Done when

- [ ] All files in ticket 009's Conquest table ship with schema pages.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-conquest-data-auto-mode`, from `fe329949`. No code yet: only research and design. Council rounds used: 0. The `wayfinder-no-publish` marker is set. The handoff came early because one context could not fit the build.

Left, in order: fixture and tests (`tdd`), source adapter, build step, records and schema, client, docs, deslop, council, report, resolve, push.

### Source facts

- PokeAPI GraphQL has no Conquest tables. Read the CSVs from `PokeAPI/pokeapi`, `data/v2/csv/`, checked at commit `acf7a9d3a061c6865648e8dc6ce970ae664962fc`. `LICENSE.md` (BSD-3-Clause) SHA-256 `1c04595dc662981c20956ae4251dfa7b62b475c345eddf98bc9b904cb2373f2c`.
- Files: all `conquest_*.csv`, plus `pokemon_species` (`conquest_order` is the gallery number), `moves`, `abilities`, `ability_names`, `types`, `items`. English is `local_language_id` 9.
- Counts match the ticket: 200, 201 (names unique), 123 moves (3 without power), 98 abilities (Conquest-only IDs are 10000 and up), 38 episodes, 242 ranks, 48,400 links, 113 evolutions, 41 transformations.
- Prose holds `$effect_chance` and `$target`, and no markdown links.

### Design decisions (decided in auto mode)

- New adapter, key `pokeapiCsv`, modeled on `scripts/history/xdCodeSource.ts` (pinned commit, `licensedRecord`). Register in `scripts/pipeline/adapters.ts`, `SOURCE_TRUST` (`curated-database`, `frozen`), `tests/pipeline/adapters.test.ts`. Its fixture is `tests/fixtures/pipeline/<fixture>.json.gz`; save the whole extract.
- Join species, moves, abilities, items and types through `sourceIds.pokeapi` of the built records. A miss fails the build. Warrior, skill, kingdom and episode IDs are PokeAPI identifiers, checked against `ID_PATTERN`. Conquest-only ability IDs are `toId(name)` and must not collide with an ability ID.
- Ship `conquest/species/index.json` (`{id, galleryNumber}`) and `conquest/warriors/index.json` (`{id, name, archetype?}`) as well as the ticket's files, so `list` works.
- Keep prose verbatim, and document the two placeholders. `effects`: `{shortEffect, effect}`; `ranges`: `{name, description, targets}`; `displacements`: `{name, shortEffect, effect, affectsTarget?}`. Abilities: `{id, name?}`, name only on Conquest-only ones.
- Client `dex.conquest`, not on views: `species` and `warriors` with `get`/`list` (no filters; species renames apply), `moves`, `abilities`, `skills`, `kingdoms`, `episodes`. Extend `tests/client/loading.test.ts` to prove no ordinary call reads `conquest/`.

### Also touch

`scripts/pipeline/layout.ts` (write, counts), `steps.ts` `OUTPUT_FILES` and `stepData.ts`, `scripts/checks/schema.ts` `OUTPUT_SCHEMAS` (`tests/gate/output-schemas.test.ts`), `PAGES` in `scripts/docs/schema.ts`, `src/records.ts`, `src/dex.ts`, `src/client.ts`. `pathPattern` in `scripts/release/diff.ts` folds the single files under `conquest/` into `conquest/*.json`; check the fingerprint and release tests. Then the CONTRIBUTING "Adding a field" list: `CHANGELOG.md`, `NOTICE`, `LICENSE-DATA`, `docs/limitations.md` (60 abilities have no description), ADR 0005, schema fingerprint, API report.

Read first: this ticket, ticket 009's Conquest section, `scripts/history/xdCodeSource.ts`.
