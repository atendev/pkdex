# What the unread game files hold

Read on 2026-12-27 for [ticket 005](../tickets/005-unread-game-files.md), at the commits the build pins: PKHeX `cd20cbe`, XD-Code `ecb439a`, za-textport `0eb14d7`, pokered `1982c0c`, pokegold `5141f8d`, pokecrystal `96e5274`, pokeemerald `6794a61`, pokefirered `ce6406d`. Paths are relative to each repository.

**How counts were made.** Binary files: decoded by a scratch script from the layouts in PKHeX's loaders. The decode was not checked against PKHeX running. C# and assembly: counts of source lines that open an entry, so they include unused or duplicate entries.

**Difficulty.**

- **Easy**: fixed binary records or JSON.
- **Medium**: assembly, C data or script commands, or binary that also needs a join table.
- **Hard**: values written as C# source. [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) covers numbers from binary tables, not parsing code, and leaves that open. Reading these needs an owner decision first.

For every encounter file, location numbers are the source's own. Each needs a join table to pkdex locations. Whether PokeAPI's game indices join for Generations 1 to 7 is **unverified**.

## Answers to the named items

| Item | Where | Count | Difficulty |
| --- | --- | --- | --- |
| Grand Underground slots | 2 PKHeX files | 23,379 (BD), 24,144 (SP) | Easy to decode, meaning unclear |
| Static, gift, trade | PKHeX C#, pret scripts | See below | Hard (C#), Medium (pret) |
| Raid | 10 PKHeX files | See below | Easy to Medium |
| Outbreak | `encounter_outbreak_paldea.pkl` | 12,636 | Easy. Event outbreaks, not the ordinary ones |
| Pokémon GO | 2 PKHeX files | 18,791 + 3,580 | Easy, but GO is not a pkdex game |
| Price tables | pret, za-textport. None found in PKHeX or XD-Code | See below | Easy to Medium |
| Unnamed Arceus items | `ItemStorage8LA.cs` | 137 numbers without a record | No names to read |

## PKHeX: binary encounter files

All under `PKHeX.Core/Resources/legality/wild/`. The build reads only `la`, `bd`, `sp`, `wild_paldea`, `za`, `hyperspace_za`, and the species of the two Grand Underground files.

### Grand Underground (`Gen8/`)

| File | Areas | Slots | Species | Species and form pairs |
| --- | --- | --- | --- | --- |
| `encounter_bd_underground.pkl` | 75 | 23,379 | 182 | 184 |
| `encounter_sp_underground.pkl` | 75 | 24,144 | 183 | 185 |

A slot is species, form, minimum and maximum level (4 bytes). All 75 areas have one slot type.

**Unclear:** there is no rate or weight, and no story or statue condition. Nothing says how the slots apply or what repeated slots mean, so a slot count must not be read as a rate.

### Raids and dens

| File (`Gen8/`, `Gen9/`) | Holds | Records | Species | Difficulty |
| --- | --- | --- | --- | --- |
| `encounter_sw_nest`, `_sh_nest` | SwSh Max Raid dens, 10 bytes each | 2,156, 2,151 | 495 each | Medium |
| `encounter_sw_dist`, `_sh_dist` | SwSh event raids, 16 bytes | 1,171, 1,179 | 273 each | Medium |
| `encounter_swsh_underground` | Max Lair (Dynamax Adventures), 14 bytes. Not the Grand Underground | 273 | 262 | Easy |
| `encounter_gem_paldea`, `_kitakami`, `_blueberry` | SV Tera raids, 24 bytes | 454, 133, 113 | 357, 93, 93 | Easy |
| `encounter_dist_paldea` | SV event Tera raids, 62 bytes | 174 | 53 | Easy |
| `encounter_might_paldea` | SV 7-star raids, 62 bytes | 56 | 50 | Easy |

13 more SwSh Crystal dens are C# in `Encounters8Nest.cs`.

**Unclear:** den numbers map to places only through a C# switch (`GetNestLocations`). The SV `RandRate` fields are weights with per-version minimums and totals; turning them into a percentage is **unverified**. Star rank, level and IV rules are partly in code, not in the file.

### Other Scarlet and Violet

| File | Holds | Records | Species | Difficulty |
| --- | --- | --- | --- | --- |
| `encounter_fixed_paldea` | Fixed-position spawns, 20 bytes, up to four locations each | 977 | 332 | Medium |
| `encounter_outbreak_paldea` | Distribution (event) mass outbreaks, 28 bytes: levels, ribbon, weather, scale, shiny, met-location bits | 12,636 | 110 | Easy to decode, Medium to use |

**Unclear:** the outbreak met-location bitmask needs a base and a bit-to-place mapping. Records carry no event date.

### Pokémon GO

| File | Species and form entries | Date-window records | Species |
| --- | --- | --- | --- |
| `encounter_go_home.pkl` | 1,178 | 18,791 | 959 |
| `encounter_go_lgpe.pkl` | 170 | 3,580 | 152 |

A record has start and end dates, shiny, gender, type, ball, flags, minimum level and minimum IV. It says what HOME or Let's Go can accept, not where to catch it. **Unclear:** the date encoding was not decoded.

### Wild files for Generations 1 to 7 and Sword and Shield

pkdex takes these games' encounters from PokeAPI, so these are unread. Where PokeAPI is `partial` (Omega Ruby, Alpha Sapphire) they could fill species and levels. Difficulty is Medium (location joins).

| Files | Slots per file | Species per file | Rate in file |
| --- | --- | --- | --- |
| `red`, `blue` | 653 | 86 | Area rate |
| `yellow` | 725 | 85 | Area rate |
| `blue_jp` | 230 | 59 | Area rate |
| `gold`, `silver` | 3,272 | 137 | Area rate, per slot for some types |
| `crystal` | 3,312 | 147 | Same |
| `r`, `s`, `e` | 1,299, 1,311, 1,403 | 113, 113, 133 | Area rate |
| `fr`, `lg` | 1,829 | 105 | Area rate |
| `rse_swarm` | 10 | 4 | Area rate |
| `d`, `p`, `pt` | 3,074, 3,053, 2,953 | 252, 253, 259 | Area rate |
| `hg`, `ss` | 7,551, 7,513 | 244 | Area rate |
| `b`, `w`, `b2`, `w2` | 2,974, 3,008, 4,195, 4,190 | 232 to 287 | None |
| `x`, `y` | 4,183 | 235 | None |
| `or`, `as` | 6,501 | 203 | None |
| `sn`, `mn`, `us`, `um` | 1,226, 1,230, 1,576, 1,578 | 193 to 260 | None |
| `gp`, `ge` | 688 | 140, 142 | None |
| `sw_symbol`, `sh_symbol` | 1,050, 1,057 | 301, 303 | None |
| `sw_hidden`, `sh_hidden` | 863, 855 | 255, 254 | None |

**Unclear:** slot type codes differ per generation and are defined in C# enums. Per-slot rates for Generations 3 and 4 come from the slot number and code tables, not the file. In `bd` and `sp` (read today for levels only) slot types exist and could give a method.

### Small binary encounter files

| File | Holds | Records |
| --- | --- | --- |
| `Gen4/encounter_walker4.pkl` | Pokéwalker: species, level, gender, four moves. 27 courses of 6 | 162 |
| `Gen3/encounter_pcny.pkl` | Pokémon Center New York event eggs | 50 |

The course unlock rules and chances are not in the Pokéwalker file (they are in `PokewalkerCourse4.cs`).

## PKHeX: static, gift and trade tables (C#, Hard)

Under `PKHeX.Core/Legality/Encounters/Data/`.

| File | Static, gift, other | In-game trades |
| --- | --- | --- |
| `Gen1/Encounters1.cs` | 35 | 26 |
| `Gen2/Encounters2.cs` | 58 | 11 |
| `Gen3/Encounters3RSE.cs` | 41 | 7 |
| `Gen3/Encounters3FRLG.cs` | 37 | 12 |
| `Gen3/Encounters3Colo.cs` | 86 (83 of them Shadow) | 0 |
| `Gen3/Encounters3XD.cs` | 97 (90 Shadow, 3 slot areas) | 4 |
| `Gen3/EncountersWC3.cs` (events) | 177 | 0 |
| `Gen4/Encounters4DPPt.cs` | 54 | 26 (22 of them My Pokémon Ranch) |
| `Gen4/Encounters4HGSS.cs` | 63 | 12 |
| `Gen5/Encounters5BW.cs` | 37 | 7 |
| `Gen5/Encounters5B2W2.cs` | 91 (26 Dream Radar) | 33 |
| `Gen5/Encounters5Dream.cs` (Entree Forest, Dream World) | 283 | 0 |
| `Gen6/Encounters6XY.cs` | 42 | 9 |
| `Gen6/Encounters6AO.cs` | 76 | 3 |
| `Gen7/Encounters7SM.cs` | 76 | 7 |
| `Gen7/Encounters7USUM.cs` | 163 | 7 |
| `Gen7/Encounters7GG.cs` | 21 | 10 |
| `Gen8/Encounters8.cs` | 676 | 22 |
| `Gen8/Encounters8a.cs` | 81 | 0 |
| `Gen8/Encounters8b.cs` | 48 | 4 |
| `Gen9/Encounters9.cs` | 84 | 33 |
| `Gen9/Encounters9a.cs` | 70 | 5 |

Entries use C# initialisers, constants, shared enums and helper constructors, so a reader has to parse code. Rows also carry trainer names and nickname tables: game text that ADR 0005 keeps out. What separates a gift from a static encounter is not always a field; it is often only a comment.

## PKHeX: event distributions

Under `PKHeX.Core/Resources/legality/mgdb/`. Fixed-size Wonder Card records, one format per generation. Easy to count, Medium to Hard to decode. They hold names and message text, which must be dropped.

| File | Records | File | Records |
| --- | --- | --- | --- |
| `event1.pkl` | 11 | `wb7full.pkl` | 16 |
| `event2.pkl` | 157 | `wc8.pkl` | 950 |
| `wc4.pkl` | 590 | `wa8.pkl` | 19 |
| `pgf.pkl` (Gen 5) | 709 | `wb8.pkl` | 18 |
| `wc6.pkl`, `wc6full.pkl` | 416, 422 | `wc9.pkl` | 229 |
| `wc7.pkl`, `wc7full.pkl` | 136, 801 | `wa9.pkl` | 38 |

A card can give an item or currency and not a Pokémon, and regional repeats are common, so these are not counts of distinct events.

## PKHeX: unnamed Arceus items

`Items/ItemStorage8LA.cs` lists 166 general, 43 recipe and 77 key item numbers, and 1 unreleased number. `tables/pkhex-arceus-items.json` leaves 137 without a pkdex item (the inventory's 136 plus Strange Ball, number 1785):

- 90 have no item record.
- 43 are crafting recipes.
- 4 are special cases (another game's Dire Hit, Snowball, a key item named like a ball, Strange Ball).

The file gives a number and its bag list only: no name, price or effect. Names are in PKHeX's text resources, which are never taken. Whether Bulbapedia lists these items with their numbers is **unverified**.

## Price tables

| File | Holds | Records | Difficulty |
| --- | --- | --- | --- |
| pokered `data/items/prices.asm`, `tm_prices.asm` | Base price by position | 97, 50 | Easy |
| pokered `data/items/marts.asm`, `vending_prices.asm`, `data/events/prizes.asm` | Shop lists, vending, Game Corner prizes | 16 shops, 3, 12 | Medium |
| pokegold, pokecrystal `data/items/attributes.asm` | Price and other attributes | 256 each | Easy |
| Their `data/items/marts.asm` (plus `bargain_shop`, `rooftop_sale`, `buena_prizes`) | Shop lists | 34 pointers each | Medium |
| pokeemerald `src/data/items.h` | `.price` per item | 377 | Easy |
| pokefirered `src/data/items.json` | Item records | 375, 241 with a price above 0 | Easy |
| pokeemerald, pokefirered map scripts (`pokemart`) | Which shop sells what | 37, 23 commands | Medium |
| za-textport `Raw/item_data.json` `PriceColorfulScrew` (unread column) | Colorful Screw price | 15 nonzero of 535 | Easy |

[Ticket 110](../../all-generations/tickets/110-pret-item-prices.md) still holds: a base price is not a shop price. **Unclear:** whether a shop sells an item also depends on story flags in scripts, and Generation 2 uses `$9999` as a placeholder. A Colorful Screw price has no pkdex currency field.

## pret: other unread data

| What | pokered | pokegold | pokecrystal | pokeemerald | pokefirered |
| --- | --- | --- | --- | --- | --- |
| In-game trades | 10 | 6 | 7 | 4 | 11 |
| Gift commands | 7 `GivePokemon` | 15 `givepoke`, 1 egg | 13 `givepoke`, 1 egg | 7 `givemon`, 2 eggs | 18 `givemon`, 2 eggs |
| Scripted battle commands | **not counted** | 18 `loadwildmon` | 17 `loadwildmon` | 14 `setwildbattle` | 10 `setwildbattle` |

These are Medium: species and level may be variables set earlier in a script, and pokered's static encounters sit in map object data, not one command.

Wild tables, with rates, are also unread (pkdex uses PokeAPI):

- pokered: 57 nonempty grass or water tables in 56 map files, plus rods and `probabilities.asm`.
- pokegold, pokecrystal: 61 Johto and 30 Kanto grass maps, 38 and 24 water maps, plus fishing, headbutt trees, Bug Contest (6 counted lines each, **unverified** as the whole list), swarms and roamers.
- pokeemerald `src/data/wild_encounters.json`: 1,272 land, 275 water, 530 fishing, 30 Rock Smash slots. Battle Pyramid wild files were not counted.
- pokefirered, same file: 2,712 land, 500 water, 1,000 fishing, 140 Rock Smash slots (both versions together).

Trainer parties and dex text are also there and were not measured.

## XD-Code: unread files and fields

| File | Unread content | Count | Difficulty |
| --- | --- | --- | --- |
| `JSON/XD/Pokemon Stats raw.json` | Level-up moves, TMs, tutor moves, evolutions, held items (only base stats, types, abilities and similar are read) | 415 rows: level-up 386, TMs 372, tutors 372, evolutions 172, held item 31 and 116 | Easy. Moves and items are by name, so need joins |
| `JSON/XD/Moves raw.json` | Animation number, type-match-up flag | 375 rows | Easy |
| `JSON/XD/Items.json` | Item name list only, no price | 444 | Trailing commas. Text, not taken |
| `JSON/XD/Original *.json`, `Move Categories.json` | Names and category codes | 374 moves, 375 categories | `Original Pokemon.json` does not parse as JSON |
| `JSON/Colosseum/*` (other than `Original Moves.json`) | Move categories, effect text, room IDs | 358, 214, 196 | Easy, little value |
| `JSON/PBR/*` | Pokémon Battle Revolution names and effect text | 502, 469, 465, 277 | Not a pkdex game |
| `JSON/pokeAPI.json` | PokeAPI names and picture links | 1,518 | A copy of another source, not to be read |

No encounter, Shadow Pokémon, trainer or price table is checked in as data. The tool reads those from a game image.

## za-textport: unread files and columns

| File | Holds | Records | Difficulty |
| --- | --- | --- | --- |
| `Raw/trdata_array.json` | Trainers: class, rank, money rate, six Pokémon slots, Mega flags, AI | 3,557 | Easy |
| `Raw/tokusei_array.json` | Ability behaviour flags | 299 | Easy |
| `Raw/battle_player_damage.json` | Damage by move power, ratios, Mega ratios | 5, 5, 26 | Easy, **meaning unclear** |
| `Raw/battle_setting.json` | Global damage settings | 21 keys | Easy, **meaning unclear** |
| `Raw/personal_array.json`, unread columns | Learnsets (`Level`, `LevelPlus`), TMs, egg and reminder moves, evolutions, colour, body type, evolution stage | 1,445 rows, 594 present in game | Easy |
| `Raw/item_data.json`, unread columns | Healing, status, stat, friendship, EXP and evolution effects | 535 | Easy, **units unclear** |
| `Raw/waza_array.json`, unread rows and columns | Move flags and effect numbers | 902 moves | Easy, but holds carried-over data for unusable moves |
| `Trainers/`, `Scrubbed Data/`, language folders, `*.txt` | Game text and text renderings | Not counted | Not taken (ADR 0005) |

**Unclear:** what `LevelPlus` means, and `ZARank` and `MoneyRate` in trainer data. Whether any of the learnset or evolution columns already reach pkdex through another source was not checked here.

## PKHeX files outside this ticket's list

Also unread, seen by name and size only, contents **unverified**: `Resources/byte/levelup` (25 files), `eggmove` (13), `evolve` (13), `zukan_research` (1), `legality/misc/mastery_la.pkl` and `plus_za.pkl`, and the per-generation folders `legality/gen1` to `gen9a`.
