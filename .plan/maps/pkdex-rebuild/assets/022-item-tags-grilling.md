# 022 Item tags: grilling log

Auto mode. The main thread wrote the questions and a Sonnet grilling subagent answered them.

## Facts

Measured on 2026-12-01 with @pkmn/dex 0.10.11 Gen 9 (CAP and Custom excluded) and one PokeAPI GraphQL dump of item name, category, pocket and attributes (2,223 rows). Script: [coverage.ts](./022-item-tags-scripts/coverage.ts). @pkmn items were joined to PokeAPI rows by name slug, so crosswalked items (the 29 Z-crystal `--held` rows) show as unmatched.

- Today's `scripts/build/tags/itemTags.ts` makes tags three ways: a PokeAPI category-to-tag table (31 categories onto 20 tags), a PokeAPI attribute-to-tag table (6 attributes onto 4 tags), and 12 @pkmn fields (`megaStone`, `isBerry`, `isPokeball`, `isGem`, `zMove`, `onPlate`, `onMemory`, `onDrive`, `naturalGift`, `fling`, `boosts`, `ignoreKlutz`). Its supplements load in the constructor without `await` (F-07). 25 declared item tags never appear.
- The client has `ItemFilter { name, category, tags, generation }` (`src/types/filters.ts`).
- PokeAPI has 8 pockets (misc 1,204, key 391, machines 338, medicine 106, berries 74, pokeballs 38, battle 36, mail 36), 54 categories (none named `rare-candy`, `fossils`, `incense` or `sport-balls`, four keys of the current category table; `drives`, a fifth key, is absent too) and 7 attributes (holdable 175, holdable-active 141, countable 72, consumable 70, usable-in-battle 67, underground 48, usable-overworld 42).
- Each @pkmn flag against the PokeAPI field Item data scope already ships:

| @pkmn flag | @pkmn items | Where the matched rows sit in PokeAPI |
|---|---|---|
| `megaStone` | 92 | all 92 in category `mega-stones` |
| `isBerry` | 77 | all 67 matched in pocket `berries`. The 10 unmatched are Gen 2 berries on Item data scope's @pkmn-only table, which assigns a PokeAPI category. Every PokeAPI `berries` row that @pkmn has is flagged. |
| `isPokeball` | 28 | 27 in pocket `pokeballs`, Strange Ball in `key/event-items`. The 11 PokeAPI-only `pokeballs` rows are the Legends: Arceus balls. |
| `isGem` | 18 | all 18 in category `jewels` |
| `zMove` | 35 | none slug-matched. PokeAPI's `z-crystals` category has 29 rows, the `<name>--held` rows Item data scope's crosswalk maps to @pkmn Z-crystals. The other 6 are @pkmn-only. |
| `onPlate` | 34 | 17 plates in `plates`. The other 17 are the type Z-crystals, which @pkmn also marks. |
| `onMemory` | 17 | all in `memories` |
| `onDrive` | 4 | all in `species-specific` |
| `naturalGift` | 77 | the berries, as `isBerry` |
| `fling` | 488 | 23 categories, from machines to mega stones |
| `boosts` | 12 | all `held-items` |
| `ignoreKlutz` | 8 | 7 `effort-training`, 1 `held-items` |

- @pkmn items with a `type` source (`onPlate`, `onMemory`, `onDrive`, `zMoveType`): 56. With `itemUser`: 153, of which 92 are mega stones and 17 Z-crystals. PokeAPI's `machines` pocket is exactly category `all-machines` (338 rows). Today's category table also keys `drives`, absent from PokeAPI.
- `ITEM_TAGS` declares 37 tags. The builder also emits `plate` and `other` without declaring them, and has no code path for `battle-only`, `residual`, `contact-response`, `berry-healing`, `berry-stat`, `berry-pinch` or `berry-status`.
- Item data scope ships `category`, `pocket` and `attributes` verbatim, and `fling`, `naturalGift`, `type` (plate, memory, drive, type Z-crystal), `users` and `availability` from @pkmn. It excluded @pkmn handler keys and raw boolean flags because category covers berry, ball, gem and mega stone.
- Client API contract: an index carries the ID, name, `sourceIds` and exactly the fields its filter accepts. A field is added only with a stated filter use. Its minimum for items is `category`. The abilities index carries generation.

## Round 1

### Q1. Do items carry a `tags` field?
- A. No. Items have no `tags` field. Every source signal today's tags rename already ships as its own field (table under Q2). The schema has no `ItemTag` union.
- B. A small source-flag tag set (`berry`, `pokeball`, `mega-stone`, `z-crystal`, `gem`, `holdable`) as aliases of category, pocket and attributes.
- C. Tags from a curated table for concepts no field holds.
- Recommendation: A. B gives two filter keys for one fact, which can disagree. That is the renamed-flag problem Tag sources removed from moves and abilities (F-31). C has no candidate: every concept today's tags name maps to a field, and evolution items are referenced by ID from evolution conditions.

### Q2. Where does each of today's tags go?
- A. Accept this map. Category tags: `pokeball` → pocket `pokeballs`, `tm`/`tr` → category `all-machines`, `drive` → the `type` field (its `drives` category key is absent), `vitamin` → categories `vitamins` and `training`, and `evolution`, `medicine`, `choice`, `mail`, `type-enhancing`, `held-plate`, `memory`, `treasure`, `key`, `gem`, `berry-resist` → their PokeAPI category or pocket. `candy`, `fossil` and `incense` come from categories absent from the 2026-12-01 PokeAPI dump (`rare-candy`, `fossils`, `incense`, like `sport-balls`), so they are among the dead tags and have nothing to replace. Attribute tags: `holdable`, `consumable`, `usable-in-battle`, `usable-in-field` → raw `attributes` (`holdable` OR `holdable-active`, and so on). @pkmn tags: `mega-stone` → `mega-stones`, `berry` and `berry-natural-gift` → pocket `berries` (and the `naturalGift` field), `gem` → `jewels`, `z-crystal` → `z-crystals`, `plate`/`memory`/`drive` → their category plus the `type` field, `tossable` → the `fling` field. Dropped with no replacement: the seven tags with no code path (`battle-only`, `residual`, `contact-response`, `berry-healing`, `berry-stat`, `berry-pinch`, `berry-status`), `boosting` (@pkmn `boosts`), `ignore-klutz` (@pkmn `ignoreKlutz`) and `other` (a catch-all).
- B. A, but keep `boosts` and `ignoreKlutz` as raw @pkmn fields on items.
- Recommendation: A. Item data scope already excluded raw @pkmn boolean flags and handler keys. `boosts` (12 items) and `ignoreKlutz` (8) are battle-engine details, and the item's `effect` text describes them.

### Q3. Which fields does the items index carry?
- A. `category`, `pocket`, `attributes`, `availability`.
- B. A plus `introducedIn`.
- C. `category` only, the Client API minimum.
- D. A plus `type`, `users` and a fling-present flag.
- Recommendation: B. Each field has a filter use that a tag served or today's API offers: `pocket` for all berries or all balls, `attributes` for holdable or usable in battle, `availability` for Gen 9 battle items in a team builder, and `introducedIn` (Item data scope's field: @pkmn `gen`, else the lowest generation in the PokeAPI row's game indices) carries today's `generation` filter forward (the abilities index has generation too). C loses the berry, ball and holdable filters. D adds fields that few items carry (`type` 56, `users` 153), which category already narrows.

### Q4. What about mismatches between an @pkmn flag and PokeAPI's filing (Strange Ball in `key/event-items`)?
- A. Ship PokeAPI's filing and report it upstream, as Item data scope does for its misfilings. A pocket filter for `pokeballs` misses Strange Ball, and the spec says so.
- B. A curated `pokeball` membership table.
- C. A category override for Strange Ball.
- Recommendation: A. Item data scope ruled out override tables. One item does not justify a table, and B brings back a tag through the side door.

### Q5. What happens to today's code?
- A. `itemTags.ts`, the `ItemTag` type, `ITEM_TAGS` and `ItemFilter.tags` are deleted when the spec is implemented, which also removes the 25 dead tags. F-07 (the unawaited load) is fixed now on its own commit, because the map's Notes list it as a no-decision bug fix and the current build stays in use until then.
- B. Delete the item tag builder now.
- C. Leave everything until implementation, no fix.
- Recommendation: A. B breaks the current build and client before the spec replaces them. C leaves a race in the build that runs until implementation.

## Round 1 answers

- Q1: A accepted. Every candidate tag duplicates `category`, `pocket` or `attributes`, and no curated-table candidate exists.
- Q2: A accepted. `tossable` only meant "has a `fling` value" (488 items), so the field replaces it and no filter is promised for it. No replacement is promised for the dead tags (`candy`, `fossil`, `incense`).
- Q3: B accepted, with a filter-use sentence per index field in the spec. `introducedIn` carries today's `ItemFilter.generation`. `availability` serves team builders that list Gen 9 battle items.
- Q4: A accepted. Strange Ball is a known limit of the `pokeballs` pocket filter, and the 11 Legends: Arceus balls are in that pocket with no @pkmn entry.
- Q5: A accepted.
- Missed, settled by the main thread from earlier decisions: (1) `ItemFilter.tags` goes, and the item filter becomes `category`, `pocket`, `attributes`, `availability` and `introducedIn`, derived from the index type as the Client API contract requires. (2) The 10 Gen 2 @pkmn-only berries get a PokeAPI category from Item data scope's table, and `pocket` is derived from the category through the snapshot mapping. This ticket requires that table to give each of them a category in the `berries` pocket, so a pocket filter finds them like every other berry. No round 2 was needed.
