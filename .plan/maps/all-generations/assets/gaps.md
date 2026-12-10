# Data with no source

One row per gap. Add rows as tickets find them. [Write the final gap report](../tickets/014-final-gap-report.md) turned this into [final-gap-report.md](./final-gap-report.md), which supersedes it as the list to read (2026-12-09); this file stays as the research log, and the report's reconciliation table cites rows by their line in this file.

Status is `reported` (from research, not yet checked against a build) or `confirmed`.

| Data | Games affected | What was checked | Status | Found by |
|---|---|---|---|---|
| Catch rate history | All before the current values | PokeAPI, `@pkmn` | reported | charting research |
| Base friendship history | All before the current values | PokeAPI, `@pkmn` | reported | charting research |
| Growth rate history | All before the current values | PokeAPI, `@pkmn` | reported | charting research |
| Gender ratio history | All before the current values | PokeAPI, `@pkmn` | reported | charting research |
| Height and weight history | All before the current values | PokeAPI, `@pkmn` | reported | charting research |
| Base experience history | All before the current values | PokeAPI, `@pkmn` | reported | charting research |
| Item effect structure history, and price history beyond the sparse PokeAPI `itemprice` rows | All before the current values | PokeAPI, `@pkmn` | reported | charting research, corrected by ticket 001 |
| Encounters | BDSP, Legends: Arceus, Scarlet/Violet, Z-A | PokeAPI | reported | charting research |
| Wild held items | Gens 1, 2, 8 and 9 (early gens had no or other mechanics) | PokeAPI | reported | charting research |
| Effect text changes after Black/White | Gen 6 onward | PokeAPI | reported | charting research |
| Move data | Legends: Arceus | `@pkmn/sim` mod | reported | charting research |
| Any battle data mod | Legends: Z-A | `@pkmn` packages | reported | charting research |
| Move power, accuracy, PP and effects in game | Legends: Arceus | `@pkmn/sim` `gen8legends` has no moves table; PokeAPI `movechange` has 0 rows | reported | ticket 001 |
| Move values and cooldowns | Legends: Z-A, Mega Dimension | `@pkmn`, upstream `gen9legends`, PokeAPI move tables | reported | ticket 001 |
| Abilities and hidden abilities mechanic state (no source shows whether the game has abilities) | Legends: Arceus, Legends: Z-A, Mega Dimension | mods, PokeAPI (only Let's Go has a mod rule) | reported | ticket 001 |
| Any battle data mod | Legends: Z-A, Mega Dimension | `@pkmn` packages (upstream Showdown has presence, learnsets, 3 stats) | reported | ticket 001 |
| Species and forme presence | Colosseum, XD | PokeAPI dexes and game indices, `@pkmn`, Showdown `gen3colosseum` | reported | ticket 001 |
| Item presence | Colosseum, XD, Mega Dimension | PokeAPI game indices and item text, `@pkmn` mods | reported | ticket 001 |
| Evolution list | Colosseum, XD | PokeAPI, `@pkmn` | reported | ticket 001 |
| Shadow move number, PP, flags and structured effects (crit stage, ailments, recoil, drain, heal, hit count, OHKO, effect chance); Shadow type effectiveness, attacking and defending (rewritten by ticket 016) | Colosseum, XD | PokeAPI (`pp` null, no `movemeta` rows, no `typeefficacy` rows for `shadow`); `@pkmn` has no Shadow data | reported | ticket 001 |
| Full list of evolutions that work per game | Every version group, Scarlet and Violet included: a PokeAPI tag records the game where a method was recorded, not every game where it works. Edge pruning exists only for Let's Go, BDSP and Legends: Arceus | PokeAPI rows and `is_default`, `@pkmn` Gen 9 evolution fields, mod pokedex entries | reported | tickets 001, 008 |
| Evolution in Champions | Champions | PokeAPI rows, `@pkmn` mods | reported | ticket 008 |
| Wild held items | Let's Go, BDSP, Legends: Arceus, Z-A, Mega Dimension | PokeAPI `pokemonitem` | reported | ticket 001 |
| Encounters | BDSP, Legends: Arceus, Z-A, Mega Dimension, Champions | PokeAPI `encounter` | reported | ticket 001 |
| Complete item prices | All side games | PokeAPI `itemprice` (0 to 14 rows per game) | reported | ticket 001 |
| Item, move and ability text | Colosseum, XD, Mega Dimension; item and move text in Champions | PokeAPI flavour text tables | reported | ticket 001 |
| Champions learn method detail | Champions | PokeAPI (`train`), mod (`9M`) | reported | ticket 001 |
| Base stat changes specific to the game (Meditite and Medicham Attack) | Legends: Z-A | PokeAPI, `@pkmn`; difference seen in PKHeX | reported | ticket 002 |
| Move type change specific to the game (Growth is Grass) | Legends: Z-A | PokeAPI, `@pkmn`; difference seen in PKHeX | reported | ticket 002 |
| Move PP (76 moves differ from Sword/Shield) | Legends: Arceus | PokeAPI, `@pkmn/sim`; difference seen in PKHeX | reported | ticket 002 |
| Move priority, target, damage class and flags by version group | All except Let's Go and Champions mods | PokeAPI has no history, `@pkmn` is per generation | reported | ticket 002 |
| Item price by version group, beyond 24 items | All | PokeAPI `itemprice`, `@pkmn` | reported | ticket 002 |
| Item fling, effect values and presence by version group | All | PokeAPI, `@pkmn` and mods | reported | ticket 002 |
| Structured effect-change prose after Black/White | B2W2 onward | PokeAPI `abilitychange`, `moveeffectchange`; `@pkmn` text is per generation | reported | ticket 002 |
| In-game move text | Gen 1, Colosseum, XD, SwSh DLC, Mega Dimension, Champions, nearly all SV DLC | PokeAPI | reported | ticket 002 |
| In-game ability text | Colosseum, XD, SwSh DLC, Legends: Arceus, Z-A, Mega Dimension, most of Champions | PokeAPI | reported | ticket 002 |
| In-game item text | Gens 1 and 2, Colosseum, XD, all DLC groups, Mega Dimension, Champions | PokeAPI | reported | ticket 002 |
| Blizzard freeze chance and Swift accuracy | Japanese Blue (`blue-japan`) | `@pkmn/mods` `gen1jpn` covers Japanese Red/Green only; PokeAPI has no row | reported | ticket 004 |
| Item presence | Let's Go, Legends: Arceus, Legends: Z-A (PokeAPI item text is not presence) | PokeAPI item text rows, `@pkmn` mods | reported | ticket 005 |
| Presence of non-battle items | Brilliant Diamond-Shining Pearl (`gen8bdsp` covers battle items only) | `@pkmn/sim` `gen8bdsp`, PokeAPI game indices (per generation) | reported | ticket 005 |
| Item presence by version group | Every group whose items come only from PokeAPI `itemgameindex`, which is per generation | PokeAPI, `@pkmn` | reported | ticket 005 |
| Appearance presence: appearances carry no presence in any group, and inherit from their forme | All | PokeAPI, `@pkmn` | reported | ticket 005, rewritten by ticket 050 (spec Appendix A row 34) |
| Forme presence inside a generation where no sub-mod exists, for formes with no learnset rows anywhere (no PokeAPI row, so the learnset check cannot catch a wrong generation value and `exceptions/presence-unknown.json` is the only fix) | Every version group that takes its generation's presence because no sub-mod of its own exists | `@pkmn` sub-mods, PokeAPI forme learnsets | reported | ticket 005, rewritten by ticket 050 (spec Appendix A row 24) |
| Move presence other than Shadow moves: `moves` is `partial` there, every move outside the Shadow scope reads `unknown` in the roster | Colosseum, XD | PokeAPI, `@pkmn` (`gen3colosseum` only upstream) | reported | ticket 005, rewritten by ticket 050 (spec Appendix A row 34) |
| Held items mechanic state (no source shows whether the game has held items) | Let's Go, Legends: Arceus, Legends: Z-A, Mega Dimension | `@pkmn/mods`, `@pkmn/sim` mods, upstream `gen9legends`, PokeAPI | reported | ticket 006 |
| Gender mechanic state (no source shows whether the game has gender) | Gen 1 (`@pkmn` Gen 1 still gives gender ratios) | `@pkmn`, PokeAPI (gender rate is current-only) | reported | ticket 006 |
| Breeding mechanic state (no source shows whether the game has breeding) | Colosseum, XD, Let's Go, Legends: Arceus, Legends: Z-A, Mega Dimension (Gen 1 is a cited `absent` row since ticket 017) | `@pkmn`, PokeAPI (egg groups and hatch counter are current-only) | reported | ticket 006, narrowed by ticket 017 |
| EV yield by game, and markers for the other effort systems (Gen 1-2 stat experience, Let's Go awakening values, Legends: Arceus effort levels) | Gens 1-2, Let's Go, Legends: Arceus, Legends: Z-A, Mega Dimension (the `effortYield` mechanic's `not-in-sources` rows) | PokeAPI (no effort data before Gen 3), `@pkmn` | reported | ticket 006, keyed by ticket 017 |
| Game-only mechanics with no field: Strong and Agile styles, frostbite and drowsy, Z-A move cooldowns | Legends: Arceus, Legends: Z-A, Mega Dimension | `@pkmn/sim` `gen8legends` (no moves, items or abilities tables), upstream `gen9legends` | reported | ticket 006 |
| Hatch cycle history | All before the current values | PokeAPI, `@pkmn` | reported | ticket 007 |
| Bag pocket per game | All (pockets differ by game) | PokeAPI item category and pocket, `@pkmn` | reported | ticket 007 |
| Names as spelled in older games (such as Hi Jump Kick, Faint Attack) | All before the current names | PokeAPI names, `@pkmn` | reported | ticket 007 |
| Effect text splits inside a generation (PokeAPI `abilitychange` Emerald and Platinum rows, which do not ship) | Emerald, Platinum, and any other mid-generation change | `@pkmn` text is per generation | reported | ticket 007 |
| Wild held items (held item coverage `not-in-sources`; supersedes the two older wild held items rows above, which count Gen 1 and miss Champions and the DLC games; the final gap report drops them) | Gold, Silver, Crystal, both Let's Go games, Sword, Shield, both Isle of Armor and both Crown Tundra games, Brilliant Diamond, Shining Pearl, Legends: Arceus, Scarlet, Violet, both Teal Mask and both Indigo Disk games, Legends: Z-A, Mega Dimension, Champions (23 games) | PokeAPI `pokemonitem` (rows for 24 games only), `@pkmn` (no wild held item data) | reported | ticket 009 |
| Which Shadow moves each game has (PokeAPI lists 18 for generation 3 and gives no version group split, so all 18 read present in both games) | Colosseum, XD | PokeAPI moves, flavor text, machines; `@pkmn` | reported | ticket 016 |
| Shadow move values per game (PokeAPI gives one value set, which both games read at `generation` granularity) | Colosseum, XD | PokeAPI `move`, `movechange` (0 rows); `@pkmn` | reported | ticket 016 |
| Which Pokémon know which Shadow moves | Colosseum, XD | PokeAPI `pokemonmove` (0 rows for the 18 Shadow moves); `@pkmn` learnsets | reported | ticket 016 |
| Shadow Pokémon per game, Hyper Mode and purification | Colosseum, XD | PokeAPI, `@pkmn` | reported | ticket 016 |
| Blizzard freeze chance in Japanese Blue (reads the Gen 1 base; only the single-source `gen1jpn` mod gives 30%, and it applies to `red-green-japan`) | `blue-japan` | `@pkmn/mods` `gen1jpn`, PokeAPI | reported | ticket 023 |
| Swift accuracy in Japanese Blue (reads the Gen 1 base; only the single-source `gen1jpn` mod gives 100, and it applies to `red-green-japan`) | `blue-japan` | `@pkmn/mods` `gen1jpn`, PokeAPI | reported | ticket 023 |
| Forme `baseExperience` and `evYield` of the 53 Legends: Z-A megas and the Ogerpon Terastal formes (a `no-source` marker today) | Legends: Z-A, Scarlet/Violet (Teal Mask) | PokeAPI, `@pkmn` | confirmed | ticket 039 |
| Forme `height` of the four Ogerpon Terastal formes, and `weight` of Eternatus-Eternamax (a `no-source` marker today) | Scarlet/Violet (Teal Mask), Sword/Shield | PokeAPI, `@pkmn` | confirmed | ticket 039 |
| Item `name` and `introducedIn` of Hopo Berry (PokeAPI-only row 2278, no English name, no game index; a `no-source` marker today) | None known (no source ties it to a game) | PokeAPI, `@pkmn` | confirmed | ticket 039 |
| Item `introducedIn` of Oak's Parcel (PokeAPI row 543 has no game indices; a `no-source` marker today) | None known (no source gives a game) | PokeAPI, `@pkmn` | confirmed | ticket 039 |
| Pokédex `introducedIn` of the National Dex (it belongs to no version group; a `no-source` marker today) | None (the National Dex is no game) | PokeAPI | confirmed | ticket 039 |
| Blizzard effect text in Japanese Red/Green (`effect` and `shortEffect` say 10% while `ailments` ships the mod's 30%; the mod carries no text) | `red-green-japan` | `@pkmn/mods` `gen1jpn`, `@pkmn` Gen 1 text, PokeAPI | confirmed | ticket 027 |
| Item `effect` and `shortEffect` of Adamant Crystal, Griseous Core, Lustrous Globe and Strange Ball (`@pkmn` has the items and no Gen 8 entry; a `no-source` marker today) | Brilliant Diamond/Shining Pearl, Legends: Arceus | `@pkmn`, `@pkmn` mods | confirmed | ticket 029 |
| Item `price` where the PokeAPI row has no sell price: TM01 and Beast Ball (the rows are skipped; the group reads `no-source` where the snapshot has a price) | TM01 in Omega Ruby/Alpha Sapphire and Sword/Shield, Beast Ball in Ultra Sun/Ultra Moon | PokeAPI `itemprice` | confirmed | ticket 029 |
| Alpha Pokémon moves | Legends: Z-A, Mega Dimension | PokeAPI `pokemon_moves` (no method for it); `@pkmn` not checked. Fortelle/pokemon-learnsets has them but has no license | reported | ticket 058 |
| Pokéwalker moves | HeartGold, SoulSilver | PokeAPI `pokemon_moves` (no method for it); `@pkmn` not checked. Fortelle/pokemon-learnsets has them but has no license | reported | ticket 058 |
| Which games have a National Pokédex | Every version group: PokeAPI's `national` dex names no version group, so a view reads it as `unknown` (absent only in the `no-dex` groups Colosseum and XD) | PokeAPI `pokedex/national` and `version-group` pokedex lists; `@pkmn` has no Pokédex data | reported | ticket 071 |
| Which locations exist in each version group | Every version group: a location record has only its region and areas, so a view leaves locations and location areas dataset-wide | PokeAPI `location` (its `game_indices` give a generation, not a version group, and are not read); `@pkmn` has no location data | reported | ticket 071 |
| Champions learnsets of 18 formes: they ship their species' rows, not rows of their own (9 alternate formes and 9 megas) | Champions | `@pkmn/mods` 0.11.2 Champions mod (49 formes own `9M` rows, now read as method `train`); PokeAPI `pokemon_moves` (322 roster formes keep their rows); no source lists these 18's own moves, so they take their species' learnset as Showdown does | reported | ticket 080; ticket 096 reads the mod |
| Which abilities Champions lacks | Champions: the 90 abilities that no present or unobtainable forme in the shipped Champions roster carries ship `unknown` through a `partial` champions abilities cell (81 before ticket 087 made ten battle formes absent) | Checked 2026-12-09 and none says whether Champions has them: `@pkmn/mods` 0.11.2 Champions ability table (it unmarks seven abilities and marks none absent); upstream Showdown `data/mods/champions/abilities.ts` sha `412331b93fce9a8d4d1678a7eca0279de6df6661` (the same seven rows, no absent mark); PokeAPI `abilityflavortext` for `champions` (rows for only the eight Champions-new abilities) and no PokeAPI ability presence table | confirmed | ticket 086, ticket 088, ticket 090 |
| Which abilities exist in the game: every ability reads `unknown` (or `future` past the group's generation), the abilities coverage cell is `not-in-sources`, and shipped formes carry the spec 4.2 `no-source` marker on `abilities` | Legends: Arceus, Legends: Z-A, Mega Dimension | `@pkmn/sim` `gen8legends` mod (no ability data), vendored upstream `gen9legends` mod (no abilities file), `tables/mechanics.json` abilities row (`not-in-sources`, the cause of row 23); a `@pkmn/data` generation filter is the generation's table, not the game's | confirmed | ticket 093 |
| Which abilities Brilliant Diamond/Shining Pearl lacks | Brilliant Diamond/Shining Pearl: the 99 abilities of Generation 8 or earlier that no present or unobtainable forme in the shipped BDSP roster carries (for example Aerilate, Battle Bond, Comatose, Dancer, Dazzling, Delta Stream, Desolate Land, Galvanize, Grass Pelt, Neuroforce, Parental Bond, Power of Alchemy, Primordial Sea and Shields Down) ship `unknown` through a `partial` BDSP abilities cell. The nine abilities the mod marks `Past` read absent | Checked 2026-12-09 and none says whether BDSP has them: `@pkmn/sim` `gen8bdsp` mod ability table (marks only the nine DLC abilities, IDs 259 to 267, and no uncarried one); PKHeX `cd20cbed02fb817663cd52ee711418a5d4563a4c` `PKHeX.Core/Legality/Legal.cs` line 115 (`MaxAbilityID_8b = MaxAbilityID_8_R2`, 267, which is the save format's range, not the game's table; 258 is only the generation 8 count minus the mod's nine marks, not a game-data count) | confirmed | ticket 091, ticket 094 |
