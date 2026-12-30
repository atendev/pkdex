---
type: task
blocked_by: [008-learn-methods, 017-one-time-pokemon]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship Paldea, Hisui and Z-A spawns and the Pokéwalker

## Question

Wider `WildPlace` and `WildZone` rows, the seven new locations, the Pokéwalker courses and the Grand Underground level table (`dex.locations.undergroundLevels`).

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md), [How extra learnset sources ship](../../restore-omitted-data/tickets/011-learnset-shape.md). Read their Answers. Do not reopen them.

## Tests

- The build fails if PokeAPI adds one of the seven places.
- Existing Serebii rows keep their values.
- Pokéwalker rows carry unlock Watts and moves.
- Pokéwalker slots and learn rows come from the same read, and a test checks that they agree.
- The Grand Underground has `unlock` and the rare rows' `rareShare`.

## Done when

- [ ] Every spawn family in ticket 012 ships, with page coverage reported per game.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-wild-places-pokewalker-auto`, last code commit is the second `wip:` one.

Done: page extractor (`scripts/history/bulbapediaSpawns.ts`), row builders (`scripts/history/spawnRows.ts`), schemas (`scripts/schema/world.ts`), seven own locations, `wildZones` coverage flag, PKHeX fixed spawns and walker level/gender, cave unlocks, rare rows and level table, `tables/bulbapedia-forms.json`, pipeline wiring. Never built or tested.

Left, in order:
1. `bun run typecheck`: add `undergroundLevels` to `scripts/pipeline/stepData.ts`; fix the `locations` Map type in the wild-places step; fix test fixtures (walker level/gender, wild `fixed: []`).
2. Public side: `src/records.ts` `WildPlace`, `WildZone`, `Unlock`, `UndergroundLevel`, new kinds, coverage `wildZones` (every field needs `@source`); `dex.locations.undergroundLevels()`; schema checks and layout for `underground-levels.json`; `generate`, `api-report`.
3. `bun run build`. Check the row counts, forms table errors and the level table. New pages: `spawns-*`, `pokewalker-courses`, 18 cave pages.
4. Tests from the ticket, `bun test tests`, `bun run docs:check`.
5. Docs: CHANGELOG (breaking: new kinds, two underground rows per cave), NOTICE, LICENSE-DATA, limitations, schema page, ADR 0005 (spawn pages, Great Crater, Pokéwalker page, fixed spawn file, walker level/gender), CONTEXT.md.
6. deslop, council, decision report, `## Answer`.

Decisions (auto mode):
- A detailed row replaces the bare Serebii row with the same place, kind and forme.
- Grand Underground: separate visible and rare rows.
- Not shipped, list as gaps: Mega Dimension hyperspace lists, Saison Canal and other non-zone Z-A pages, gift and mission-only rows, Paldea `entry9/special` rows, herd `group` values, the Research Station story battles.
- Great Crater ships its table of fixed encounters.
- `rate`, `spot` and Solaceon rows belong to ticket 019, as do ORAS and Backlot.

Problem: the first build stopped on a Bulbapedia 503 for an ability description page. The code says a refusal is not worked around. Waiting and running once more is reasonable; stop if it fails again. `.cache` was copied from the main checkout. Raw pages are in this session's scratchpad `pages/`.

Council: not started, round 0.
