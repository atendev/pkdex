# PKHeX wild encounter tables: what they hold, and why nothing ships yet

Source: kwsch/PKHeX, commit `cd20cbed02fb817663cd52ee711418a5d4563a4c` (the pin of the personal tables), directory `PKHeX.Core/Resources/legality/wild`. Fetched 2026-12-09 into a clean directory with a blobless depth-1 fetch, read as untrusted data. Nothing is integrated: no source module, manifest entry, cache entry, fixture, coverage change or doc change. The schema cannot hold what the tables give, so this stops at the design decision in [ticket 099](../tickets/099-pkhex-wild-encounters.md).

## Licence

Unchanged from [the personal tables report](./pkhex-personal-report.md). `LICENSE` at the pin is the plain GNU GPL version 3 text (sha256 `ccb349b4132ed7737f25e5adebfe61f3d52dca33708df1e50352320438d1d4c2`, re-checked), the project declares `GPL-3.0-or-later`, and the README names extra terms only for QR code generation and shiny sprites. The wild files are binary tables of numbers, in the same directory tree as the personal tables. No surprise. [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) already lists `wild` as allowed.

## The files

60 `.pkl` files under `legality/wild`: 58 game files and two Pokémon GO files that are out of scope. Per game, one file or a few: Generation 1 to 7 files per version, Generation 8 `bd`, `sp`, `la`, `sw_*` and `sh_*` (symbol, hidden, nest, dist), Generation 9 `wild_paldea` and several raid, outbreak and fixed files, and `za` and `hyperspace_za`. The static, gift and trade tables are not files. They are C# source (`Encounters*.cs`: `new(species, form, level…) { Location = n }` lines), so reading them would mean parsing C# at the pin. Not done.

All files are one container: a 2-byte tag, a 16-bit count and a table of entry offsets (32-bit starts and ends, 16-bit for the Z-A files). Layouts were read from the pinned `EncounterArea*.cs` loaders, and only offsets are recorded here:

| Game | File | Entry | Slot |
|---|---|---|---|
| Legends: Arceus | `la` | count of location numbers, those numbers (bytes), padding to even; slot type; slot count | 8 bytes: species (16-bit), form, alpha flag, min level, max level, gender, flawless IV count |
| Brilliant Diamond, Shining Pearl | `bd`, `sp`, `bd_underground`, `sp_underground` | location (16-bit), slot type, 1 spare | 4 bytes: a 16-bit word with the species in its low 10 bits and the form in its top 5, then min and max |
| Scarlet, Violet and both DLCs | `wild_paldea` | location (byte), 1 spare, cross-from location, 1 spare | 8 bytes: species (16-bit), form, gender, min, max, time mask, weather mask |
| Legends: Z-A | `za` | location (16-bit), 2 reserved | 8 bytes: species (16-bit), form, gender, min, max, alpha, shiny |
| Mega Dimension (Hyperspace) | `hyperspace_za` | same as `za` | same |
| Omega Ruby, Alpha Sapphire, X, Y | `or`, `as`, `x`, `y` | location (16-bit), slot type, 1 spare | 4 bytes as `bd` |
| Black 2 and White 2, Ultra Sun and Ultra Moon | `b2`, `w2`, `us`, `um` | same | 4 bytes as `bd` |
| Emerald, Platinum, HeartGold and the like | `e`, `pt`, `hg` | location (byte), slot type, area rate; Generation 4 adds 16-bit ground tile flags | 10 bytes: species (16-bit), form, slot number, min, max and four more bytes |

Every target file decodes with zero stray bytes. [pkhex-wild-decode-check.py](./pkhex-wild-decode-check.py) prints the counts below.

## Sanity checks

- The decoded Emerald, Platinum and HeartGold tables hold no species PokeAPI lacks for the game, and X and Ultra Sun hold 1 and 2. A wrong layout would put garbage species in.
- Levels, Sword symbol and hidden tables against PokeAPI, for five species checked: the minimum matches for four (Caterpie 2, Pikachu 10, Gyarados 4, Wooper 7), and Drednaw is 26 against 24. The maximum differs where PokeAPI lists a boost to 60.
- The Paldea location numbers agree with the C# comments in the pinned source for 17 places (Gimmighoul static table: 006 South Province Area One, 012 Area Two, 020 Area Three, 014 Area Four, 018 Area Five, 016 Area Six, 022 West Province Area One, 026 Area Two, 034 East Province Area One, 032 Area Three, 024 Asado Desert, 038 Glaseado Mountain, 040 Casseroya Lake, 046 North Province Area One, 048 Area Two, 058 West Paldean Sea, 109 Socarrat Trail), and each of these is the PokeAPI location whose generation-ix game index is that number.
- Every slot's minimum level is at most its maximum, in every file.

## What each game's file really holds

| Field of an encounter record | Legends: Arceus | Brilliant Diamond, Shining Pearl | Scarlet, Violet, Teal Mask, Indigo Disk | Legends: Z-A | Mega Dimension |
|---|---|---|---|---|---|
| Species and form | yes | yes | yes | yes | yes |
| Min and max level | yes | yes | yes | yes | yes |
| Rate or slot weight | no | no | no | no | no |
| Method | no (one slot type: standard, distortion, landmark, mass outbreak regular or massive; land, water and fishing are not split) | yes, from slot type: grass, surf, old, good and super rod, rock smash, honey tree (the underground files are one type) | no | no (standard against hyperspace only) | no |
| Conditions | alpha flag, gender, flawless IV count | none | time mask, weather mask, gender | alpha, shiny, gender | alpha, shiny, gender |
| Version split | n/a (one game) | yes, two files | no: one file for Scarlet, Violet and both DLCs | n/a | n/a |
| Location | number, no name | number, no name | number, name through PokeAPI | number, no name | one number, no name |

Counts per file:

| Game | Areas | Slots | Distinct (location, species, form, min, max) | Location numbers |
|---|---|---|---|---|
| Legends: Arceus | 1,738 | 7,132 | 2,754 (first location of an area, alpha counted) | 105 |
| Brilliant Diamond | 747 (360 empty) | 5,200 | 5,182 (with slot type) | 160 |
| Shining Pearl | 747 (360 empty) | 5,199 | 5,181 | 160 |
| Brilliant Diamond underground | 75 | 23,379 | not counted | 75 |
| Shining Pearl underground | 75 | 24,144 | not counted | 75 |
| Scarlet, Violet and DLCs | 400 | 26,861 | 18,098 | 80 |
| Legends: Z-A | 99 | 1,121 | 1,118 | 99 |
| Mega Dimension | 1 | 1,248 | 1,246 | 1 |

### Location numbers

pkdex locations come from PokeAPI, and PKHeX has no names in the binary files (the names are in its game text, which ADR 0005 excludes). The only join in reach is PokeAPI's own `location_game_indices`: a game index per generation for a location. I checked it per game against facts in the pinned source:

- **Scarlet, Violet and DLCs: the join holds.** 75 of 80 location numbers have a generation-ix game index, covering 26,343 of 26,861 slots. The unmapped numbers are 50, 72, 75, 124 and 200 (518 slots). The mapped names are the Paldea provinces, Kitakami (numbers 132 to 170) and Blueberry (174 to 194) places. The 17 checks above all agree.
- **Legends: Arceus: no join.** PokeAPI's generation-viii indices are the Galar ones. 28 of 105 numbers hit a Galar place, which is not the Hisui place. None is usable. PokeAPI has 89 Hisui locations and no number for them.
- **Brilliant Diamond and Shining Pearl: no join, and a wrong one is possible.** The numbers are the remake's own. Number 197 is Valley Windworks in the pinned source and Diglett's Cave in PokeAPI generation iv. 39 of 160 numbers hit a generation-iv index, and the one place checked (197) is a different place.
- **Legends: Z-A and Mega Dimension: no join.** 31 of 99 numbers coincide with Paldea indices and name a Paldea place. PokeAPI has no Z-A location.

Joining by number without a per-game check would put wrong names on records. For the games that matter, the number is the key and the name is not recoverable without game text.

### Forms

(species, form) maps through `tables/pkhex-formes.json` for most slots: Legends: Arceus 6,872 of 7,132, Brilliant Diamond 2,586 of 5,200, Scarlet and Violet 26,026 of 26,861, Z-A 1,052 of 1,121. The rest are cosmetic forms that pkdex holds as `appearance` (Unown letters, Flabébé, Shellos, Gastrodon, Minior, Vivillon) and sentinels for a random form (30 and 31 in the Scarlet and Violet file). The crosswalk's appearance rule would take them. No Z-A form table exists in `pkhex-formes.json`, which holds the games that have a personal table.

## What is lost against a full encounter record

pkdex's `Encounter` (`version`, `forme`, `appearance?`, `method`, `conditions`, `minLevel`, `maxLevel`, `rate`) requires `method`, `conditions` and `rate`, each from PokeAPI, and a `LocationArea` holds the encounters and needs a named location.

- Rate: no wild file has any. Only the Generation 3 and 4 files have an area-level rate and a slot number, and no target game is one of those.
- Method: only Brilliant Diamond and Shining Pearl, and only as the table's slot type.
- Conditions: Scarlet and Violet have time and weather masks. The mask bits are PKHeX's own legality flags, not game text, and pkdex's condition slugs are PokeAPI's (`time-day`, `swarm-yes` and the like), so a mapping would be new vocabulary.
- Location name: only Scarlet and Violet.
- Version split: none for Scarlet and Violet. Scarlet-only and Violet-only species both appear (Oranguru and Passimian, a version-exclusive pair, have 17 slots each). The base game, the Teal Mask and the Indigo Disk are one list: a Paldea area's slot list is not split by DLC. A record for `scarlet` would also assert Violet-only species.
- Brilliant Diamond and Shining Pearl differ properly (12 species only in Brilliant Diamond, 13 only in Shining Pearl).

## Agreement with PokeAPI where both have rows

Compared by species per location (location number joined through PokeAPI's game index, which holds for Generation 3 to 7) and by level range per species. PokeAPI data was read live from its GraphQL service, one query per version.

| Game | PKHeX slots | PokeAPI rows | Locations in both (of PokeAPI's) | PokeAPI species-per-location also in PKHeX | PKHeX only | Level range equal per species |
|---|---|---|---|---|---|---|
| Omega Ruby | 6,501 | 526 | 47 (62) | 193 of 218 (89%) | 308 | 57 of 100 |
| X | 4,183 | 1,470 | 37 (46) | 378 of 387 (98%) | 41 | 151 of 234 |
| Black 2 | 4,195 | 3,850 | 64 (68) | 702 of 761 (92%) | 69 | 224 of 255 |
| Ultra Sun | 1,576 | 1,216 | 59 (75) | 544 of 668 (81%) | 72 | 223 of 258 |
| Platinum | 2,953 | 4,231 | 64 (76) | 878 of 892 (98%) | 2 | 249 of 259 |
| HeartGold | 7,551 | 6,215 | 87 (99) | 1,057 of 1,130 (94%) | 0 | 224 of 244 |
| Emerald | 1,403 | 1,647 | 62 (81) | 414 of 427 (97%) | 0 | 127 of 133 |
| Sword (symbol and hidden) | 1,913 | 10,796 | not joined | not compared | not compared | 2 of 281 |

Kinds of disagreement:

- PKHeX lacks species PokeAPI has: static, gift, swarm, special-condition and trade encounters (the C# tables), and for Sword the other tables.
- PKHeX has species PokeAPI lacks: expected where PokeAPI is partial. Omega Ruby and Alpha Sapphire have 526 PokeAPI rows against 6,501 PKHeX slots, and the 308 species-per-location rows only PKHeX has are what a fill would add.
- Level range: PKHeX stores the area's own range per slot and PokeAPI stores the range it lists, which for Generation 4 differs by method and for Sword adds the boost. Equal per species on 57 to 96% of species (Sword 1%).

PokeAPI is not overridden for any of these games.

## Games the data could fill

None can ship as a full or `partial` record under today's schema. Coverage in `tables/encounter-coverage.json` is unchanged.

| Game | Blocker |
|---|---|
| Legends: Arceus | No location name, no rate, no method. |
| Brilliant Diamond, Shining Pearl | No location name, no rate. Method and version split are fine. |
| Scarlet, Violet | No rate, no method, no version split (a record for one version asserts the other's exclusives). Names are fine. |
| The Teal Mask, The Indigo Disk | As Scarlet and Violet, and Paldea areas are not split by DLC. The Kitakami and Blueberry location numbers can be told apart by range, as an inference. |
| Legends: Z-A, Mega Dimension | No location name, no rate, no method. |
| Omega Ruby, Alpha Sapphire (`partial`) | Names are fine, methods come from slot type, and 308 species-per-location rows are new. No rate, so a PKHeX row cannot be added to PokeAPI's per-method rate sums, and an area would mix rated and rate-less rows. |

## Options for the decision

1. Widen the encounter record. `rate`, and `method` and `conditions` where absent, become `T | Missing` ([ADR 0003](../../../../docs/adr/0003-missing-values-are-markers.md): breaking, and readers check `isMissing()`). Scarlet and Violet, Brilliant Diamond and Shining Pearl and Omega Ruby and Alpha Sapphire ship with `rate` as `no-source`. Still blocked for Legends: Arceus, Z-A and Mega Dimension (no location name) and for Scarlet and Violet's version split.
2. A location number without a name. A location with only `sourceIds` and a source number, no `name`, for the games that have no name. Changes `Location` and `LocationArea` (name is required) and the client's `Location` view.
3. A species-level index instead of locations: `forme -> game -> {minLevel, maxLevel, source}` for each game, with no rate, method or place. Honest about what the tables give, answers "can I find this forme in the wild in this game", fits all five games, and needs a new file type and a coverage state like "species and levels only".
4. Evidence only. Keep the tables as a check: a forme with wild slots in a game whose roster says absent is a disagreement to review. No encounter record changes. ADR 0005 already says a table never decides presence.
5. Ship nothing. Coverage stays `none` for the nine versions.

Needs a user decision: 1 and 2 change the public schema, and 3 adds a coverage state and an index. The coverage vocabulary today is `none`, `partial` and `present`.

## Notes for the next steps

- Step 3 (XD-Code) and step 4 (pret) cover Colosseum, XD and Generation 1 to 3. PokeAPI already has dense rows for those, so the same comparison applies: the join by game index worked for Generation 3 (Emerald 10 of 1,403 slots unmatched).
- The checks above used PokeAPI's generation game indices as the only name source. A source that has its own location names (the pret maps, XD-Code) can supply them without game text only if they are identifiers, not display text.
- The local `.cache` holds a trimmed PokeAPI set (50 to 100 rows per version), so a comparison against full PokeAPI rows needs the live service, as used here. Fetched wild file hashes at the pin: `encounter_la.pkl` e39f106c…, `encounter_bd.pkl` 4fbb5138…, `encounter_sp.pkl` eb505102…, `encounter_wild_paldea.pkl` 66f765e1…, `encounter_za.pkl` 38299970…, `encounter_hyperspace_za.pkl` 5a456eff….
