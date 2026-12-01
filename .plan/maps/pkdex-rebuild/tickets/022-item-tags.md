---
type: grilling
blocked_by: [009-tag-sources, 018-item-data-scope]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:39:15Z
assets: []
---

# Item tags

## Question

Do items carry tags, and if so which ones and from what source? [Tag sources](./009-tag-sources.md) gave item tags to Item data scope, and [Item data scope](./018-item-data-scope.md) gave them back to Tag sources, so neither decided. Today's `itemTags.ts` declares tags of which 25 never appear, and its load isn't awaited (F-07).

Apply the Tag sources policy (a source flag or a curated table, never a heuristic). Decide whether item tags ship at all or whether PokeAPI `category`, `pocket` and `attributes` plus @pkmn fields already cover what clients filter by. If tags ship, list them with a source each, and say whether they appear in the items index.

## Answer

Decided in auto mode. The main thread wrote one grilling round and a Sonnet grilling subagent accepted every recommendation. Facts were measured on @pkmn/dex 0.10.11 Gen 9 and one PokeAPI GraphQL dump of item category, pocket and attributes. The facts, questions and answers are in the [grilling log](../assets/022-item-tags-grilling.md), the script is in [022-item-tags-scripts/](../assets/022-item-tags-scripts/), and the reasoning is in the [decision report](../assets/022-item-tags-report.md).

**Items carry no tags.** Item records have no `tags` field, and the schema has no item tag union. This applies the Tag sources policy: every source flag today's item tags rename already ships as its own field under Item data scope, and no concept needs a curated table. A tag copied from those fields would be a second filter key for one fact, the renamed-flag problem Tag sources removed from moves and abilities (F-31). The closed-vocabulary tag checks from Tag sources have nothing to check on items. The validator fails on any item record that has a `tags` field.

**Where today's tags go.** The table covers all 37 tags declared in `ITEM_TAGS` (`src/types/tag.ts`) plus `plate` and `other`, which the builder emits without declaring.

| Today's tags | Replacement |
|---|---|
| `mega-stone`, `gem`, `z-crystal`, `evolution`, `medicine`, `choice`, `type-enhancing`, `berry-resist`, `treasure`, `mail` | `category` (`mega-stones`, `jewels`, `z-crystals`, `evolution`, `medicine`, `choice`, `type-enhancement`, `type-protection`, `loot` and `collectibles`, `all-mail`). @pkmn `megaStone` and `isGem` match `mega-stones` and `jewels` exactly. |
| `vitamin` | two categories, `vitamins` and `training`. A filter names both. |
| `tm`, `tr` | category `all-machines`, which is exactly the `machines` pocket (338 rows, no row in one and not the other). The items index has no TM-versus-TR filter. The Learnset model made TM, HM or TR a machine attribute, so a client reads it from `machines.json`, or from the item ID prefix (230 `tm`, 100 `tr` and 8 `hm` rows, such as `tm01` and `tr01`). |
| `key` | pocket `key` |
| `berry`, `berry-natural-gift` | pocket `berries` (every matched @pkmn berry is there) and the `naturalGift` field |
| `pokeball` | pocket `pokeballs`. Strange Ball sits in `key/event-items` and is missed, a known limit reported upstream. The pocket also holds the 11 Legends: Arceus balls, which @pkmn lacks. |
| `plate`, `held-plate`, `memory` | categories `plates` and `memories`, plus the `type` field |
| `drive` | the `type` field and `users` (Genesect). Today's `drives` category key is absent from PokeAPI. The 4 drives sit in the broader `species-specific` category. |
| `holdable`, `consumable`, `usable-in-battle`, `usable-in-field` | raw `attributes` (`holdable` or `holdable-active`, and so on) |
| `tossable` | the `fling` field. It only meant "has a fling value" (488 items), so no filter replaces it. |
| `boosting`, `ignore-klutz`, `other` | dropped. `boosts` and `ignoreKlutz` are @pkmn battle-engine fields that Item data scope already excluded. `other` was a catch-all. |
| `candy`, `fossil`, `incense` | dropped. Their source categories (`rare-candy`, `fossils`, `incense`, like `sport-balls` and `drives`) are absent from the 2026-12-01 PokeAPI dump of 54 categories. |
| `battle-only`, `residual`, `contact-response`, `berry-healing`, `berry-stat`, `berry-pinch`, `berry-status` | dropped. The builder has no code path that emits them. Where a source holds the idea, it is a berry category (`in-a-pinch`, `picky-healing`, `medicine`) or effect text. |

The 10 Gen 2 @pkmn-only berries get a PokeAPI category from Item data scope's table, and `pocket` follows from it. That table must give each of them a category in the `berries` pocket, so a pocket filter finds them too.

**Items index and filter.** The items index carries `category`, `pocket`, `attributes`, `availability` and `introducedIn`, and the item filter is derived from it. The spec gives each its filter use: `category` for a class such as mega stones or Z-crystals, `pocket` for all berries or all balls, `attributes` for holdable or battle-usable items, `availability` for team builders listing Gen 9 battle items (absent on PokeAPI-only items, never defaulted), and `introducedIn` (Item data scope's field: @pkmn `gen`, else the lowest generation in the PokeAPI row's game indices) to carry today's `generation` filter forward. `type`, `users` and `fling` stay off the index. `type` is on 56 @pkmn items and `users` on 153 (92 mega stones and 17 Z-crystals), category already narrows both, and `fling` is on 488 items without being a filter anyone asked for.

**Today's code.** `scripts/build/tags/itemTags.ts`, the `ItemTag` type, `ITEM_TAGS` and `ItemFilter.tags` are deleted when the spec is implemented, which also removes the 25 never-produced tags. The F-07 unawaited load is fixed now (commit `5d2ce40`), because the current build runs until then.

**Assumptions for the open tickets.** Public docs set: this answer assumes the docs set has no item tag page, and that item filtering is documented through the category, pocket, attributes, availability and `introducedIn` filters. Pokédex coverage: no effect. Item data scope gives items no Pokédex field, so how dexes are modelled cannot change this answer.

**Excluded.** An item `tags` field, alias tags over category, pocket or attributes, a curated item tag table, a `pokeball` membership table or a Strange Ball override, raw @pkmn `boosts` and `ignoreKlutz`, and `type`, `users` or fling in the items index.

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | grill 2m, implement 1m, audit 5m (4 rounds), gate 31s | tools 71 (11 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 140k | cost $3.20 opus-5-5 + $0.04 haiku-5-5 + $0.09 sonnet-5-5
