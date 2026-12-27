# Species, forme, item and nature facts we drop

Answer to [ticket 002](../tickets/002-species-item-facts.md), measured 2026-12-27.

## Sources and method

| Short name | Source | Pin | Licence |
| --- | --- | --- | --- |
| PokeAPI | [`data/v2/csv`](https://github.com/PokeAPI/pokeapi/tree/acf7a9d3a061c6865648e8dc6ce970ae664962fc/data/v2/csv) | commit `acf7a9d3` (2026-12-21) | BSD-3-Clause (`LICENSE.md`). Game names and game text in it stay Nintendo's and The Pokémon Company's |
| @pkmn | `node_modules/@pkmn/dex` and `sim` | 0.11.2 | MIT |

- "Ships" means a full offline build of branch `feat/flavor-text` from `.cache/sources` (1,025 species, 1,378 formes, 2,262 items, 953 moves).
- PokeAPI counts come from the CSV files. The build reads PokeAPI's GraphQL (fetched 2026-12-24). The two were not compared row by row.
- Sizes are minified JSON of the values alone, keyed by id. They are estimates of added package size, not a built result. The built `data/` is 68 MB on disk.
- Both licences are already in `NOTICE`.

## Summary

| Item | Verdict |
| --- | --- |
| Habitat | New |
| Contest data | New |
| Berry flavours and growing data | New. Natural Gift repeats |
| Nature flavours | Repeat (5-row rule) |
| Baby, legendary, mythical flags | Repeat |
| `nfe`, `canHatch`, `canGigantamax`, `battleOnly`, mega, `maxHP` | Repeat |
| Gender differences, forms-switchable, `mother`, `maleOnlyHidden`, `cannotDynamax`, `eventOnly` | New |
| `gmaxUnreleased`, `unreleasedHidden` | Nothing to add |
| Event `source`, `emeraldEventEgg` | New |
| Static `encounters` | New (overlap with places not checked) |
| Fling power | 210 new values |
| Fling effect | Repeat |
| Item flags and tags | Repeat, except `boosts` and `ignoreKlutz` |
| Ride builds | Names, heights and pictures new. Battle data repeats |
| Minior rows | Colour names and pictures new. Battle data repeats |
| Conquest | New |

## New

### Habitat

- **Check:** no species record has a habitat field. Nothing shipped gives it.
- **Source:** `pokemon_species.habitat_id`, `pokemon_habitats`, `pokemon_habitat_names`.
- **Coverage:** 386 of 1,025 species (151 of Gen 1, 100 of Gen 2, 135 of Gen 3). 9 habitats, all with English names. That these are the FireRed and LeafGreen Pokédex habitats is unverified.
- **Size:** 8 KB.

### Contest data

- **Check:** no move record has a key containing "contest". The only shipped contest fact is the beauty condition on evolution methods.
- **Coverage and size:**

| Data | Source | Count | Size |
| --- | --- | --- | --- |
| Contest type per move | `moves.contest_type_id` | 467 moves (Gen 1-4 moves only) | 18 KB with the two below |
| Contest effect per move | `moves.contest_effect_id` | 354 moves (Gen 1-3) | |
| Super contest effect per move | `moves.super_contest_effect_id` | 467 moves (Gen 1-4) | |
| Types: name, flavour, colour | `contest_type_names` | 5 | under 1 KB |
| Effects: appeal, jam, text | `contest_effects`, `contest_effect_prose` | 33 | 8 KB |
| Super effects: appeal, text | `super_contest_effects`, `super_contest_effect_prose` | 22 | 3 KB |
| Combos | `contest_combos`, `super_contest_combos` | 235 and 6 pairs | 6 KB |

- All 467 moves and every combo move map to a shipped move.
- `flavor_text` is game text. The `effect` column of `contest_effect_prose` looks like PokeAPI's own writing (BSD-3).
- **Gap:** the other 486 shipped moves have nothing. Omega Ruby and Alpha Sapphire and BDSP contest values are not in these tables (not searched elsewhere).

### Berry flavours and growing data

- **Check:** item records have no flavour, firmness, size or growth field.
- **Source:** `berries`, `berry_flavors`, `berry_firmness`, `berry_firmness_names`.
- **Coverage:** 68 rows, all mapping to shipped items. Flavours 320 rows (64 berries, 144 above zero). Firmness 64, size 64, max harvest 66, growth time 66, soil dryness 64, smoothness 64.
- The berries pocket ships 83 items. 16 have no row: the Gen 2 berries and the Let's Go and golden berries.
- **Size:** 11 KB.
- **Repeat part:** `natural_gift_power` and `natural_gift_type_id` match a value in the shipped `history.*.naturalGift` for 66 berries, with no mismatch. (The current value is marked `did-not-exist`.) `hopo-berry` has neither.

### Species flags

| Flag | Source | Coverage | Check that it is new | Size |
| --- | --- | --- | --- | --- |
| Has gender differences | PokeAPI `pokemon_species.has_gender_differences` | 102 species | Only 4 formes have kind `gender`, and no shipped sprite set has a female variant. 98 of the 102 cannot be told from shipped data | under 2 KB |
| Forms switchable | PokeAPI `pokemon_species.forms_switchable` | 71 species | 6 have no `changesFrom`, `revertsTo` or `trigger` (Burmy, Deerling, Sawsbuck, Furfrou, Xerneas, Basculegion), and 88 species with such a link are not flagged | under 2 KB |
| `mother` | @pkmn species | 3 (Nidoran-M, Volbeat, Indeedee) | No shipped field | under 1 KB |
| `maleOnlyHidden` | @pkmn species, Gen 3-5 data | 22, 31 and 39 species in Gen 3, 4 and 5. None later | No shipped field | under 1 KB |
| `cannotDynamax` | @pkmn species | 6 formes (Zacian, Zamazenta, Eternatus) | No shipped field | under 1 KB |
| `eventOnly` | @pkmn learnsets | 203 species entries are `true`, 202 map to a forme | Having events does not imply event-only | 4 KB (estimate) |

### Event and static-encounter details

`eventData` itself ships: 1,462 events on 522 formes. @pkmn holds 1,513. The other 51 are 46 on CAP or Pokéstar entries, 4 on `gastrodoneast` and 1 on `vivillonpokeball`. The last two are appearances with nowhere to hold events.

| Data | Source | Coverage | Check that it is new | Size |
| --- | --- | --- | --- | --- |
| Event `source` | @pkmn `eventData[].source` | 55 events (`gen8bdsp`, `gen8legends`, `gen9legends`) | `EventSchema` has no such key | 1 KB |
| `emeraldEventEgg` | @pkmn `eventData[].emeraldEventEgg` | 19 events | Same | under 1 KB |
| `encounters` | @pkmn learnsets | 449 records on 253 species (252 map): generation, level, sometimes ball (21), `maxEggMoves` (24), gender, nature, IVs, abilities, hidden ability | No forme field holds them. Whether the shipped place encounters already imply some of them was **not checked** | 17 KB |

`encounters` and `eventOnly` also touch learnset legality, so ticket 010 may want them.

### Fling power

- **Source:** `items.fling_power` (672 items). Shipped `fling` comes from @pkmn (488 items).
- **Check:** joined on item id. 461 equal, 1 differs (`flower-sweet`: ships 0, PokeAPI 10), **210 items have a PokeAPI power and no shipped fling**. 27 shipped items have no PokeAPI power.
- The 210 include 31 loot, 25 curry ingredients, 21 vitamins, 21 nature mints and most medicine.
- **Size:** 4 KB.
- The 210 values were not checked against a game. Ticket R/018 chose not to use PokeAPI's fling power.

### `boosts` and `ignoreKlutz`

- **Source:** @pkmn items. `boosts` on 13 items (stat stages the item gives). `ignoreKlutz` on 8 (Ability Shield, Macho Brace and the six Power items).
- **Check:** no shipped item has either key. The fact is only in effect prose.
- **Size:** under 1 KB.

### Ride builds

- **Rows:** 8 non-default PokeAPI `pokemon` rows (10264-10271). The default rows are the shipped Koraidon and Miraidon.
- **Repeat part:** types, stats, abilities, moves, weight and base experience equal the base row.
- **New part:**
  - Height: Koraidon builds are 3.5 m (base 2.5 m), Miraidon modes 2.8 m (base 3.5 m).
  - English form names, such as "Limited Build" and "Drive Mode" (10 names with the two defaults).
  - Pictures: each row has one image file in PokeAPI sprites. Koraidon and Miraidon sprinting or drive, and gliding or glide, have official artwork. The other four have some other file.
- **Size:** under 2 KB.

### Minior rows

- **Rows:** 6 extra meteor rows (orange to violet, 10130-10135). Red meteor is the shipped `minior-meteor`. The 7 core rows already ship as appearances of `minior`.
- **Repeat part:** types, stats, abilities, moves, items, height, weight and base experience equal the red meteor row.
- **New part:** six form names and their pictures (3 files each, official artwork included). The colour of a meteor changes nothing in battle.
- **Size:** under 1 KB.

### Pokémon Conquest

- **Check:** no record or Pokédex holds Conquest data. `conquest-gallery` is a crosswalk `drop`.
- **Source:** the `conquest_*.csv` tables, the `conquest-gallery` Pokédex, and `pokemon_species.conquest_order`.
- **Coverage:**

| Data | Count |
| --- | --- |
| Species with stats (5 stats; `energy` is named but has no values), a move, and abilities (560 rows) | 200 |
| Moves with Conquest power, accuracy, effect, range | 123, all shipped moves. Only 4 have the main-series power |
| Abilities used | 98, of which 60 are Conquest-only and ship nowhere. All 60 have English names, none has prose |
| Evolution conditions | 113 |
| Warriors, ranks, skills | 201 (all with English names), 242, 63 |
| Max link (rank by species) | 48,400 rows, 8,860 of them zero |
| Kingdoms, episodes | 17, 38 |
| Move effects, ranges, displacements | 51, 21, 5 |
| Warrior transformations | 41, with 89 species rows and 7 warrior rows |

- `conquest_order` equals the gallery number for all 200, so ship one of them.
- **Size:** about 0.75 MB with max links nested by rank and species. As plain row objects it is 3.6 MB, 3.3 MB of it max links.

## Repeats

| Data | Check |
| --- | --- |
| Baby, legendary, mythical | PokeAPI marks 19, 71, 23 species. The shipped `tags` hold exactly the same national numbers |
| Nature likes and hates flavour | All 20 non-neutral natures follow one rule: Attack spicy, Defense sour, Sp. Atk dry, Sp. Def bitter, Speed sweet, liked for the raised stat and disliked for the lowered one. Neutral natures name one flavour as both. The rule itself is not in shipped data, so ticket 009 may still want it as a 5-row table |
| `nfe` | 483 shipped formes. 482 formes evolve from in `evolution-chains`. They differ only on `rockruff-dusk`, `gimmighoul-roaming` (`nfe`, no chain row) and `meltan` (chain row, not `nfe`) |
| `canHatch` (31 explicit, 29 map) | Equals the 19 `baby` species plus the 10 parents of babies that have `babyTriggerItem` (Chansey, Snorlax, Marill and so on). The rest @pkmn computes from egg groups and pre-evolution |
| `canGigantamax` (34) | G-Max moves ship with `gmaxForme` |
| `battleOnly` | All 39 have `changesFrom`, `revertsTo` or `trigger` |
| PokeAPI `is_battle_only` (157), `is_mega` (97) | All map to formes. Covered by `kind`, `trigger`, `changesFrom` or `revertsTo`. Exceptions are PokeAPI quirks: `xerneas` and `cherrim` defaults flagged battle-only, and 6 megas that pkdex calls `transformation` |
| `maxHP` | Ships as `fixedMaxHp` |
| `gmaxUnreleased` | No entry is set in Gen 3-9 data |
| `unreleasedHidden` | Ships as `hiddenAbilityUnreleased`. Current data has none |
| Fling effect (33 items) | 6 status or flinch effects match shipped `status` and `volatileStatus`. The other 27 are "berry effect" (pocket `berries`) and "herb effect" (White and Mental Herb) |
| PokeAPI item flags (615 rows, 248 items) | Equal to shipped `attributes` on every item |
| @pkmn `isBerry`, `isGem`, `isChoice`, `isPrimalOrb`, `megaStone` | Fully covered by `pocket`, `category` or forme `trigger` |
| @pkmn `isPokeball` (28) | Covered by pocket `pokeballs`, except `strangeball` |
| @pkmn `onPlate`, `onDrive`, `onMemory`, `zMoveType`, `forcedForme`, `zMove`, `itemUser` | Covered by item `type`, `users`, forme `trigger` or move `zCrystal` |
| @pkmn item `tags` (13 Gen 2 items, "True Past") | Those sampled ship `introducedIn: 2` and `availability: past`. Not all 13 were checked |

## Found on the way, not named in the ticket

All new, all PokeAPI, no shipped field.

| Data | Source | Coverage | Size |
| --- | --- | --- | --- |
| Pokéathlon stats per forme (min, base, max of 5) | `pokemon_form_pokeathlon_stats` | 554 form rows, 498 matching a forme id (the rest were not mapped) | 29 KB |
| Pokéathlon changes per nature | `nature_pokeathlon_stats` | 25 natures | 3 KB |
| Battle Palace style preferences per nature | `nature_battle_style_preferences` | 25 natures | 7 KB |

## Not checked

- No value was checked against a game or a second source, apart from the joins above.
- Sizes of `eventOnly`, ride builds, Minior rows and the small flags are estimates.
- Whether PokeAPI's GraphQL exposes every CSV table used here. Habitat names, contest and Conquest tables are not in the build's queries, so new queries are needed.
