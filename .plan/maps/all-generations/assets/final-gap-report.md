# Final gap report: data no source supplies

Written 2026-12-09 for the last ticket of the all-generations map, [Write the final gap report](../tickets/014-final-gap-report.md). It replaces [gaps.md](./gaps.md) as the list to read. `gaps.md` stays as the research log.

After this report, [ticket 097](../tickets/097-za-textport-integration.md) read the Legends: Z-A game dump. It closes most Z-A and Mega Dimension counts below (`no-source` 18,524 to 12,055), so read [the integration report](./za-textport-report.md) first for areas that name those groups.

## How this was checked

An offline build of the code at commit `c3b1276`, with the full source cache, passes (0 errors, 40 warnings, 12,002 files). I read its build report's list of every missing value and its coverage cells, then reconciled every `gaps.md` row against them by hand. No build check matches gap rows to missing values ([Settle the gap row check](../tickets/037-gap-row-check.md)), so this report is the check. Nothing outside `.plan/` was changed except one link line in `docs/limitations.md`.

The raw counts are in [014-missing-by-code.txt](./014-missing-by-code.txt) and [014-mechanics-states.txt](./014-mechanics-states.txt). The working notes are in [014-reconciliation-notes.md](./014-reconciliation-notes.md).

## The totals

The build report lists 46,187 missing values.

| Code | Count | Is it a gap? |
|---|---|---|
| `no-source` | 18,524 | Yes. A value the game has and no source supplies. |
| `did-not-exist` | 21,870 | No. The game never had the field (egg groups in Gen 1, fling before Gen 4, no hidden ability slot). |
| `none-in-this-game` | 5,793 | No. The game has the field and the entity has nothing (no natural gift, a move with no power). |

Only the `no-source` values and the coverage cells below are gaps. Every `no-source` field in the build matches a gap row, and no row is orphaned. The two checks the ticket asked for:

- **Rows to missing values.** Every kept row below names the build field or coverage cell it matches. Rows with no counterpart are the "no history" rows (area 10) and the design rows (area 12); they describe fields that have no history overlay at all, so the build cannot list them.
- **`absent` mechanic rows.** The mechanics table has 36 `absent` cells in five mechanics (abilities 7 groups, breeding 4, heldItems 4, hiddenAbilities 15, natures 6). No kept gap row names one. The one old row that did, the charting-research "Wild held items" row, which named Gen 1, is dropped. The gender row ("Gender mechanic state, Gen 1") has no mechanic key in the table, so it folds into the gender ratio history row.

## What a user sees where a gap is

- A top-level or history value is a `{ "missing": "no-source", "note": ... }` marker where the field belongs ([Overlays and missing values](../../../../docs/schema/overlay.md)). Test it with `isMissing()`.
- A presence or coverage question reads `unknown` in the roster or `not-in-sources` / `partial` in the coverage cell. Read the cell before you treat an empty list as "not found here".
- Where a game has a different value from the current games and no source gives it, pkdex ships the current value (or the generation's value) and does not mark the difference. Areas 10 and 11 are these.
- **Fill it yourself.** Add an entry to `tables/manual-fill.json` with the key `<kind>:<id>:<fieldPath>[:<versionGroup>]`, the value, the source and the date ([Manual fill file](../../../../docs/manual-fill.md)). It ships empty (0 entries). Presence for formes with no learnset rows is filled in `exceptions/presence-unknown.json` (13 entries today).

## Areas

Each area names the games, the count in the final build, what ships instead and the source that might close it. Sources are those the map allows: PokeAPI, `@pkmn`, upstream Showdown, and PKHeX and pret as cited checks only (they are not a value source). Collecting from Bulbapedia or by hand is out of scope for the map.

### 1. Legends: Arceus, Legends: Z-A and Mega Dimension, game data

The three games have no battle data mod that carries a moves, items or abilities table, and PokeAPI has no change rows for them.

| Data | Count (`no-source`) | Ships instead |
|---|---|---|
| Move `accuracy`, `power`, `effect`, `shortEffect` | 831 move-group values: Arceus 153, Z-A 339, Mega Dimension 339 | `no-source` marker |
| Move `ailments`, `critRatio`, `drain`, `heal`, `multihit`, `ohko`, `pp`, `recoil`, `statChanges` | 849 each: the 831 above plus the 18 Shadow moves | `no-source` marker |
| Forme `abilities` and `hiddenAbilityUnreleased` | 1,307 each: Arceus 279, Z-A 514, Mega Dimension 514 | `no-source` marker |
| Forme `evYield` | Arceus 279, Z-A 465, Mega Dimension 465 (and 53 at top level, area 7) | `no-source` marker |
| Forme `baseStats` for Meditite and Medicham Attack | 4 (Z-A 2, Mega Dimension 2) | `no-source` marker |
| Move `type` of Growth (Grass in Z-A) | 2 (Z-A 1, Mega Dimension 1) | `no-source` marker |
| Abilities, hidden abilities, held items mechanic state | `not-in-sources` for the three games (held items also Let's Go) | Every ability reads `unknown` (or `future` past the group's generation) |
| Game-only mechanics with no field (Strong and Agile styles, frostbite and drowsy, Z-A cooldowns, awakening values, effort levels) | No field | Listed in `docs/limitations.md`, Game mechanics |

Closing sources: a later `@pkmn` or upstream Showdown mod for `gen9legends` and a `gen8legends` table; PokeAPI `movechange` rows; PKHeX as a check on the Z-A base stat and type rows (it shows the difference but is not a value source).

### 2. Colosseum and XD, Shadow records and presence

| Data | Count | Ships instead |
|---|---|---|
| The 18 Shadow moves: number, PP, flags and every structured effect field | 18 per field at top level, plus 18 per field in `moveSnapshots` (11 fields) | `no-source` marker |
| Shadow type effectiveness | `type.damageTaken` 37: top level 1, Colosseum 18, XD 18; `typeSnapshots.damageTaken` 1 | `no-source` marker |
| Which Shadow moves each game has, their values per game, and which Pokémon know them | No rows (PokeAPI gives 18 moves for generation 3 and no version group split; 0 learnset rows for them) | All 18 read present in both games, at generation granularity |
| Shadow Pokémon per game, Hyper Mode, purification | No record | None |
| Species and forme presence | `colosseum.formes` and `xd.formes` `not-in-sources` | `unknown` |
| Item presence | `colosseum.items` and `xd.items` `not-in-sources` | `unknown` |
| Move presence other than Shadow moves | `colosseum.moves` and `xd.moves`: 18 present, 935 `unknown` (`partial`) | `unknown` |
| Breeding mechanic state | `breeding` `not-in-sources` for both games | Egg groups `no-source` (area 5) |

Closing sources: upstream Showdown `gen3colosseum` covers only Colosseum and no Shadow values; no source for XD is known.

### 3. Gen 1 and Gen 2, Let's Go, and the effort systems

`effortYield` is `not-in-sources` for 10 groups: Red/Green (Japan), Blue (Japan), Red/Blue, Yellow, Gold/Silver, Crystal, Let's Go, Legends: Arceus, Legends: Z-A and Mega Dimension. These games use other systems (Gen 1 and 2 stat experience, Let's Go awakening values, Arceus effort levels), and PokeAPI has no effort data before Gen 3.

Forme `evYield` `no-source` counts: Red/Blue, Yellow, Blue (Japan) and Red/Green (Japan) 151 each; Gold/Silver and Crystal 251 each; Let's Go 188. The pkdex value for these groups is the marker. Closing source: none known; the manual fill file only.

### 4. Gen 1 mechanic states and the Japanese games

- Blizzard freeze chance and Swift accuracy in Japanese Blue (`blue-japan`) read the Gen 1 base. Only the single-source `gen1jpn` mod gives 30% and 100, and it covers Japanese Red/Green only. Closing source: a mod or PokeAPI row for Japanese Blue.
- Blizzard text in `red-green-japan`: `effect` and `shortEffect` say 10% while `ailments` ships the mod's 30%. The mod carries no text. Re-checked in the final build and still true. Closing source: text for Japanese Red/Green from PokeAPI or a later mod; none exists today. Until then, trust `ailments`.

### 5. Breeding and egg groups

`species.eggGroups` is `no-source` for 1,895 records: Colosseum 386, XD 386, Let's Go 153, Legends: Arceus 242, Legends: Z-A 364, Mega Dimension 364. The `breeding` mechanic is `not-in-sources` for the same six groups (Gen 1's four groups are `absent`, which is not a gap). Hatch cycle history is area 10. Closing source: none known for the side games; PokeAPI egg groups are current-only.

### 6. Item data

| Data | Count | Ships instead |
|---|---|---|
| `item.price` | 138 `no-source`: TM01 in 21 groups, TM02 in 18, and 99 Poké Ball values across 12 Poké Ball items (premier 10, which includes Black/White and Black 2/White 2; dive, luxury, nest, net, repeat, timer 9 each; dusk, great, heal, quick, ultra 7 each), in 23 version groups. All 138 values by group (TM01, TM02 and Poké Ball values together): Red/Green Japan 1, Blue Japan 1, Colosseum 10, XD 10, Diamond/Pearl 1, HeartGold/SoulSilver 1, Platinum 1, Black/White 3, Black 2/White 2 3, X/Y 2, Omega Ruby/Alpha Sapphire 2, Sun/Moon 2, Ultra Sun/Ultra Moon 2, Let's Go 11, Sword/Shield 2, Isle of Armor 14, Crown Tundra 14, Legends: Arceus 12, Teal Mask 14, Indigo Disk 14, Legends: Z-A 2, Mega Dimension 14, Champions 2. 21 + 18 + 99 = 138 | `no-source` marker where the snapshot has a price and the group's PokeAPI row has none |
| `item.effect` and `shortEffect` of Adamant Crystal, Griseous Core, Lustrous Globe and Strange Ball | 8 each, in Brilliant Diamond/Shining Pearl and Legends: Arceus | `no-source` marker |
| Item `name` and `introducedIn` of Hopo Berry; `introducedIn` of Oak's Parcel | 1 and 2 | `no-source` marker |
| Held items mechanic state | Let's Go, Legends: Arceus, Legends: Z-A, Mega Dimension (`not-in-sources`) | Wild held items read per area 8 |
| Item presence | `legends-arceus.items`, `legends-za.items`, `lets-go.items`, `mega-dimension.items`, `colosseum.items`, `xd.items` `not-in-sources`; BDSP items 27 present, 2,030 `unknown` | `unknown` |

Item presence by version group is generation-granular wherever the only source is PokeAPI's `itemgameindex`. Closing sources for price and presence: PokeAPI `itemprice` rows (0 to 14 per game today), a BDSP non-battle item table (the `gen8bdsp` mod covers battle items only).

Closing sources for the effect text and single-record item fields: for the effect text of the four items, `@pkmn` has the items and no Gen 8 entry for them, so none is known; for Hopo Berry's name and `introducedIn` and Oak's Parcel's `introducedIn`, none is known either, since no source ties either item to a game (gaps.md lines 71, 72, 75).

### 7. Single records

- Forme `baseExperience` (53) and `evYield` (53) of the 53 Legends: Z-A Megas (49) and Ogerpon Terastal formes (4; Legends: Z-A and Scarlet/Violet Teal Mask): `no-source` at top level.
- Forme `height` of the four Ogerpon Terastal formes (Teal Mask) and `weight` of Eternatus-Eternamax (Sword/Shield): `no-source`.
- Pokédex `introducedIn` of the National Dex (it belongs to no version group): `no-source`.
- Closing sources for these single records: none known. PokeAPI and `@pkmn` give nothing, so the manual fill file is the way (keys such as `forme:ogerpon-teal-tera:height`).
- National Pokédex and locations by version group: PokeAPI names no version group for the `national` dex or for a location, so a view reads the dex as `unknown` (`absent` only in the `no-dex` groups Colosseum and XD) and leaves locations and location areas dataset-wide.

### 8. Encounters and wild held items

Encounter coverage (`tables/encounter-coverage.json`): `none` for 12 games (Legends: Arceus, Brilliant Diamond, Shining Pearl, Scarlet, Violet, both Teal Mask, both Indigo Disk, Legends: Z-A, Mega Dimension, Champions), `partial` for 2 (Omega Ruby, Alpha Sapphire, PokeAPI#1542 and #1732). Dataset notes: trade encounters missing (PokeAPI#1451), one-time encounters (#695), Hisui (#1017), Sun/Moon shaking grass (#1454). Ships instead: an empty list with the coverage status. Closing source: PokeAPI backfill of those issues.

Wild held items (`tables/held-item-coverage.json`): `not-in-sources` for 23 games (Gold, Silver, Crystal, both Let's Go, Sword, Shield, both Isle of Armor, both Crown Tundra, Brilliant Diamond, Shining Pearl, Legends: Arceus, Scarlet, Violet, both Teal Mask, both Indigo Disk, Legends: Z-A, Mega Dimension, Champions), `absent` for 6 (the Generation 1 games, which fall in 4 version groups), `present` for 24. The table counts games; the `heldItems` mechanic row counts version groups. Closing source: PokeAPI `pokemonitem` rows; `@pkmn` has no wild held item data.

### 9. Champions

| Data | Count | Ships instead |
|---|---|---|
| Champions learnsets | 67 formes in the 389-forme roster have no `champions` learnset entry and borrow none, from 50 species (the 23 added in update 1.3.0, 26 older species, and Greninja, whose only affected forme is greninja-bond) | The forme has no `champions` rows; the learnset lookup returns nothing |
| Which abilities Champions lacks | 90 abilities that no present or unobtainable forme in the shipped roster carries (`champions.abilities` `partial`) | `unknown` |
| Evolution in Champions | `evolution` `not-in-sources` | The generation 9 evolution value |
| Learn method detail | PokeAPI `train` and the mod's `9M` carry no more | One method |

The 67 are: the 23 species Champions update 1.3.0 added (grumpig, flygon, zangoose, seviper, kecleon, regirock, regice, registeel, latias, latios, porygon-z, heatran, regigigas, cryogonal, cobalion, terrakion, virizion, regieleki, regidrago, grafaiai, flamigo, dondozo, tatsugiri) with 9 formes the same update added (latias-mega, latios-mega, heatran-mega, tatsugiri-droopy, tatsugiri-stretchy, three Tatsugiri Megas and greninja-bond, a forme of Greninja, the 50th species), 32 formes together; and 35 formes of 26 older species (arboliva, baxcalibur, cinderace, farfetchd, gogoat, golisopod, grapploct, indeedee, inteleon, mabosstiff, mr-mime, pawmot, perrserker, persian, pincurchin, polteageist, rillaboom, salamence, sinistcha, sirfetchd, squawkabilly, swalot, thievul, toxtricity, vivillon, wigglytuff). The old gap row said 23 species; the final build shows more. This count is not in the build report's missing list (a missing learnset row is not a marker); it is a scan of the built `presence/champions.json` and `learnsets/` files, saved with the forme list in [014-champions-learnset-scan.txt](./014-champions-learnset-scan.txt). The cause is the build, not the sources: PokeAPI's `champions` learnset rows (cache fetched 2026-12-05 to 2026-12-08) have none for them, the build reads PokeAPI only for Champions learnsets, and the `@pkmn/mods` 0.11.2 Champions mod holds them. The [source hunt](./source-hunt-2026-12-09.md) found that 49 of the 67 formes have their own `9M` learnset in the mod (all 23 species added in 1.3.0 and 26 older species), 13 inherit the base species' learnset in Showdown and 5 have an empty entry whose base species has one. [Read the Champions learnsets from the `@pkmn/mods` Champions mod](../tickets/096-champions-learnsets-from-mod.md) is the ticket that closes it. Closing source: the mod's Champions learnsets, with a base-species fallback.

### 10. Fields with no history (the current value ships for every game)

Catch rate, base friendship, growth rate, gender ratio (and so the Gen 1 gender state), height and weight, base experience, hatch cycles, bag pocket per game and older names (such as Hi Jump Kick and Faint Attack) have no history overlay in the build. The current value ships for every earlier game. Sources: PokeAPI and `@pkmn` hold current values only. Price history exists on 23 item records only.

### 11. History inside a generation

History exists at generation granularity for move priority (111 overlays), target (134), category (414), flags (959) and item fling (9,806 overlay values, counted from the build's history output; the 9,800 `did-not-exist` fling markers in the missing list are a different count and are not gaps). What is missing is a split inside a generation (for example the Emerald and Platinum `abilitychange` rows that do not ship, and a move that changed between two games of one generation). The generation value ships for each game of the generation. Closing source: a per-version-group source; none is known.

### 12. Rules rather than gaps

- Appearances carry no presence of their own and inherit from their forme.
- Formes with no learnset rows anywhere cannot be checked by the learnset check, so a wrong generation value needs an `exceptions/presence-unknown.json` entry (13 entries today).
- `evolution` is `present` for Colosseum and XD with the generation 3 value; no source shows a difference.
- Alpha Pokémon moves (Z-A, Mega Dimension) and Pokéwalker moves (HeartGold, SoulSilver) are not shipped: PokeAPI has no method for them, and Fortelle/pokemon-learnsets has them but no license.
- The full list of evolutions that work per game: PokeAPI tags the game where a method was recorded, not every game where it works. Edge pruning exists for Let's Go, BDSP and Legends: Arceus only.

### 13. Brilliant Diamond and Shining Pearl abilities

150 BDSP abilities that no roster forme carries sit behind a `partial` abilities cell, and only 99 of them read `unknown`: 99 of Generation 8 or earlier that no BDSP roster forme carries read `unknown` (for example Aerilate, Battle Bond, Comatose, Dancer, Dazzling, Delta Stream, Desolate Land, Galvanize, Grass Pelt, Neuroforce, Parental Bond, Power of Alchemy, Primordial Sea, Shields Down), and 51 of Generation 9 read `future`. Only the 99 are a gap. The nine DLC abilities the mod marks `Past` read absent. Checked 2026-12-09: the `gen8bdsp` mod does not mark any other; PKHeX's `MaxAbilityID_8b` (267) is the save format's range, not the game's table. Closing source: a BDSP ability table.

## Reconciliation of gaps.md

The table has one line per `gaps.md` row, numbered by its line in that file. Actions: kept, merged (into the row named), rewritten (to the new text above) and dropped.

| Line | Row | Action | Where |
|---|---|---|---|
| 9 to 14 | Catch rate, friendship, growth rate, gender ratio, height and weight, base experience history | Kept | Area 10 |
| 15 | Item effect structure history and price history | Rewritten: item `effect`, `shortEffect`, `fling` and `naturalGift` have history overlays (ticket 007), so only price history is still sparse: 23 records | Areas 6 and 11 |
| 16 | Encounters (charting research) | Merged into line 32 | Area 8 |
| 17 | Wild held items (charting research) | Dropped: superseded by line 62; it also named Gen 1, an `absent` cell | |
| 18 | Effect text changes after Black/White | Dropped: named by ticket 007 | |
| 19, 21, 22 | Move data and values for Arceus and Z-A | Merged | Area 1 |
| 20, 24 | Any battle data mod (Z-A; Z-A and Mega Dimension) | Merged | Area 1 |
| 23 | Abilities and hidden abilities mechanic state | Kept, merged with line 83 | Area 1 |
| 25 | Species and forme presence, Colosseum and XD | Kept | Area 2 |
| 26, 47, 49 | Item presence (three rows) | Merged into the item presence cells (`colosseum.items`, `xd.items`, `lets-go.items`, `legends-arceus.items`, `legends-za.items`, `mega-dimension.items`: 6 of the 11 `not-in-sources` presence cells; the other 5 are formes and abilities); line 49's per-group granularity note stays in area 6 | Areas 2 and 6 |
| 27 | Evolution list, Colosseum and XD | Merged into line 29: closed in effect | Area 12 |
| 28, 63 to 66 | Shadow rows | Kept, line 28 rewritten with the build's counts | Area 2 |
| 29 | Full list of evolutions that work per game | Kept | Area 12 |
| 30 | Evolution in Champions | Kept | Area 9 |
| 31 | Wild held items (ticket 001) | Dropped: superseded by line 62 | |
| 32 | Encounters (ticket 001) | Kept, merged with line 16 | Area 8 |
| 33, 40, 76 | Item prices | Merged and rewritten: 138 `no-source` values, not "TM01 and Beast Ball" | Area 6 |
| 34 | Item, move and ability text | Dropped: named by ticket 007 | |
| 35 | Champions learn method detail | Kept | Area 9 |
| 36 | Meditite and Medicham Attack | Kept | Area 1 |
| 37 | Growth type | Kept | Area 1 |
| 38 | Arceus move PP (76 moves) | Merged: all 153 Arceus moves have `pp` `no-source` | Area 1 |
| 39 | Move priority, target, class and flags by version group | Rewritten: history exists per generation | Area 11 |
| 41 | Item fling and presence by version group | Rewritten: fling history exists per generation | Area 11 |
| 42 to 45 | Structured effect-change prose; in-game move, ability and item text | Dropped: ticket 007 (line 95 of its text) names lines 42 to 45 for this ticket to drop; ticket 002 only added lines 43 to 45 | |
| 46, 67, 68 | Blizzard and Swift in Japanese Blue | Merged into one row | Area 4 |
| 48 | Presence of non-battle items, BDSP | Kept (27 present, 2,030 `unknown`) | Area 6 |
| 50 | Appearance presence | Kept as a rule | Area 12 |
| 51 | Forme presence with no learnset rows | Kept | Area 12 |
| 52 | Move presence, Colosseum and XD | Kept | Area 2 |
| 53 | Held items mechanic state | Kept | Areas 1 and 6 |
| 54 | Gender mechanic state, Gen 1 | Folded into line 12's row (no mechanic key) | Area 10 |
| 55 | Breeding mechanic state | Kept. The `species.eggGroups` `no-source` values (1,895) are the data side of this row, in the same six games | Area 5 |
| 56 | EV yield by game | Kept | Areas 1 and 3 |
| 57 | Game-only mechanics with no field | Kept | Area 1 |
| 58 to 60 | Hatch cycles, bag pocket, older names | Kept | Area 10 |
| 61 | Effect text splits inside a generation | Kept | Area 11 |
| 62 | Wild held items, 23 games | Kept | Area 8 |
| 69 to 73 | Single records (53 megas and Ogerpon, Ogerpon height, Eternamax weight, Hopo Berry, Oak's Parcel, National Dex) | Kept | Areas 6 and 7 |
| 74 | Blizzard text, Japanese Red/Green | Kept | Area 4 |
| 75 | Item effect of four items | Kept | Area 6 |
| 77, 78 | Alpha and Pokéwalker moves | Kept | Area 12 |
| 79, 80 | National Pokédex and locations by version group | Kept | Area 7 |
| 81 | Champions learnsets for the 23 species | Rewritten: 67 formes of 50 species | Area 9 |
| 82 | Which abilities Champions lacks | Kept (90 abilities) | Area 9 |
| 83 | Abilities of the three Legends games | Merged into line 23 | Area 1 |
| 84 | BDSP abilities | Kept (99 plus 51) | Area 13 |

**Why eight rows drop.** Ticket 007 ([history fields](../tickets/007-history-fields.md), gaps line 95 of its text) named them for this ticket to drop, and ticket 009 ([wild held items](../tickets/009-wild-held-items.md), its gaps note) named the two older wild held items rows. The reasons:

- Lines 18 and 42 ("Effect text changes after Black/White", "Structured effect-change prose after Black/White"): now covered per generation. Ability, move and item `effect` and `shortEffect` have history overlays in the build, and PokeAPI's effect-change prose is not shipped (ticket 007 excludes shipping or merging it). The remaining piece, a text change inside one generation, is kept as line 61.
- Lines 34, 43, 44 and 45 (in-game item, move and ability text): game text never ships as a pkdex field (ticket 007, copyright rule), so a missing in-game text is not a gap.
- Lines 17 and 31 (two older wild held items rows): superseded by line 62, the 23-game row of ticket 009. Line 17 also counted Gen 1, an `absent` cell, and neither covered Champions or the DLC games.

Rows dropped: 17, 18, 31, 34, 42, 43, 44, 45 (8). Rows merged away: 16, 19 to 22, 24, 26 to 27, 33, 38, 40, 46, 47, 49, 54, 67, 68, 76, 83. The rest are kept or rewritten.

## What was not checked

- Nothing in this report is a fresh read of an upstream source; all counts come from the offline build on the cached sources.
