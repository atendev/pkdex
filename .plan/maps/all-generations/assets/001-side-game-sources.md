# Research: sources for side game values

Date: 2026-12-02. Extends [research-sources.md](./research-sources.md).

## Method

- Shipped data: counted from `data/` by temporary scripts.
- PokeAPI: live queries to `https://graphql.pokeapi.co/v1beta2`.
- `@pkmn/mods` and `@pkmn/sim` 0.10.11, 0.10.15 and 0.11.0: npm tarballs unpacked in a temp dir. Nothing installed. Mod files were parsed as syntax trees (TypeScript compiler), not executed. Data-only merges ran on the installed `@pkmn/dex` 0.10.11 with functions stripped.
- Upstream Showdown: `github.com/smogon/pokemon-showdown` at commit `fa76963dc18f` (2026-12-02), parsed the same way.

## 1. Who has a mod

| game | `@pkmn/mods` | `@pkmn/sim` | upstream Showdown only |
|---|---|---|---|
| Let's Go | `gen7letsgo` | no | |
| BDSP | no | `gen8bdsp` | |
| Legends: Arceus | no | `gen8legends` | |
| Legends: Z-A, Mega Dimension | no | no | `gen9legends` (one mod for both) |
| Champions | `champions`, `championsregmb` | no | newer roster than `@pkmn` |
| Colosseum | no | no | `gen3colosseum`: two move handlers and a win rule, no data |
| XD | no | no | none |

Sources: tarball listings; `@pkmn/mods` README lines 32-52; GitHub directory listings of `data/mods` and `pkmn/ps` `mods/src`. The npm package `pokemon-showdown` 0.11.11 also lists `data/mods/gen9legends` and `gen3colosseum` files.

This corrects research-sources 1.7 in part: no `@pkmn` package has Z-A, but Showdown itself does.

## 2. What each mod holds

| mod | species data | moves | other | presence list (`FormatsData` without `isNonstandard`) | learnsets |
|---|---|---|---|---|---|
| gen7letsgo | 39 entries, `evos`/`prevo` only | 18 entries; value changes on Absorb, Mega Drain, Solar Beam, Sky Attack (power, PP), Teleport (priority) | `init()` sets every species' ability to "No Ability" | 188 formes, 153 species | 173; codes 7L (with level), 7M, 7T, 7S |
| gen8bdsp | 22: `requiredItems` 17, `evoType`/`evoCondition` 4, `evos` 1 | 228: presence and one flag, no values | abilities 9 and items 206, presence only | 525 formes, 493 species | 524 entries; 8L, 8M, 8E, 8T, 8R |
| gen8legends | 10: `evos` 9, base stats 1 (Cherrim-Sunshine) | none | no moves, items or abilities tables | 279 formes, 242 species | 253; 8L, 8T, 8R |
| champions 0.11.0 | none | 262: power 25, PP 15, accuracy 5, type 2, target 1, flags 8, secondary 4 | abilities 16, items 251, new stat formula; `init()` caps PP at 20 | 349 formes, 231 species | 263; only `9M` (no method or level meaning) |
| gen9legends (upstream) | 3 base stat overrides | none | | 515 formes (99 megas), 364 species | 396; 9L, 9M, 9S, 8R |

Z-A overrides differ from what pkdex ships: Starmie-Mega attack 140 (shipped 100), Mawile-Mega 147 (105), Medicham-Mega 140 (100).

Two traps, both verified:

- A merged `Dex.mod` view is not presence. Merged BDSP leaves Calyrex, Zacian, Mew and Tyranitar all standard. Merged move flags give 737 moves for Let's Go, 665 for Legends: Arceus and 685 for Z-A, against learnset unions of 226, 176 and 339. Take species presence from the mod's own `FormatsData` entries and move presence from learnsets.
- Some rules are code, not data: the Champions PP cap and the Let's Go ability removal live in `Scripts.init()`.

## 3. PokeAPI and what pkdex ships

| game | dex entries | learnset formes (shipped) / moves | learn methods | machines | evolution rows | encounters | wild held rows | item price rows | English item / move / ability text rows | sprite formes |
|---|---|---|---|---|---|---|---|---|---|---|
| Let's Go | 153 | 207 / 223 | level, machine, tutor | 60 | 1 | 1386 | 0 | 4 | 1033 / 742 / 233 | 188 |
| BDSP | 151 (Sinnoh only) | 603 / 511 | level, machine, egg, tutor, other | 100 | 9 | 0 | 0 | 14 | 1549 / 511 / 267 | 526 |
| Legends: Arceus | 242 | 307 / 176 | level, tutor, form change | 0 | 34 | 0 | 0 | 3 | 1575 / 614 / 0 | 279 |
| Z-A | 364 (232 + 132) | 528 / 340 | level, machine, reminder, form change | 160 | 2 | 0 | 0 | 12 | 2163 / 340 / 0 | 515 |
| Mega Dimension | 132 | 0 (held under Z-A) | | 53 | 0 | 0 | 0 | 0 | 0 / 0 / 0 | none of its own |
| Champions | 254 | 337 / 496 | `train` only | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 8 | 357 |
| Colosseum | none | 455 / 347 | level, machine | 58 | 0 | 83 | 14 | 1 | 0 / 0 / 0 | none |
| XD | none | 455 / 348 | level, machine, tutor, purification | 58 | 0 | 104 | 21 | 1 | 0 / 0 / 0 | none |

- Shipped already, per version group: learnsets, Pokédexes, machines, encounters, wild held items, sprites, evolution method tags. Types, base stats, abilities and move values ship only as current values.
- All 132 Hyperspace species have a `legends-za` learnset. All 53 Mega Dimension machines equal the `legends-za` ones.
- PokeAPI adds 49 formes introduced in `mega-dimension`, all with types and six stats, 44 with abilities.
- `movechange` has rows for Let's Go only among these games. They match the mod: Absorb is 20/25 before Let's Go and 40/15 in it; Mega Drain 75/10, Solar Beam 200 and Sky Attack 200 in it. Teleport's priority is only in the mod. `abilitychange` has none for any side game.
- `itemprice` is keyed by version group (291 rows in all). It is sparse, but research-sources section 4.3 ("prices per gen: none") is wrong. pkdex's handling of this table was not checked.
- `pokemongameindex` is not presence: BDSP and Legends: Arceus both have 664 rows per version.
- Colosseum and XD learnsets look like Gen 3 copies: level-up lists equal Emerald's for 454 of 455 formes. They do not show which Pokémon are in the game.
- PokeAPI has 18 Shadow moves with null PP and no effectiveness rows with Shadow attacking. pkdex drops Shadow moves and the type by design (rebuild spec lines 172, 203).
- Legends: Arceus and Z-A mastery levels (`enhancement_level`) already ship.

## 4. Cross-check: mods against shipped PokeAPI learnsets

Membership of (forme, move) over formes both have. Level agreement means at least one shared level per move.

| game | formes compared | both | PokeAPI only | mod only | level: agree / differ |
|---|---|---|---|---|---|
| Let's Go | 173 | 4629 | 0 | 2 (starter signature moves in samples) | 1840 / 0 |
| BDSP | 500 | 23123 | 175 | 13 (samples: Deoxys) | 7573 / 0 |
| Legends: Arceus | 253 | 4594 | 55 | 0 | 1934 / 0 |
| Champions (0.11.0) | 232 | 14185 | 3 | 33 | no levels |
| Z-A (upstream) | 390 | 15139 | 208 | 1 | not compared |

Presence: every standard forme in the Let's Go, BDSP and Legends: Arceus mods has a shipped learnset. Species counts match PokeAPI dexes for Let's Go (153), Legends: Arceus (242) and Z-A (364). BDSP's 493 species come only from the mod.

Champions disagrees three ways:

| source | roster |
|---|---|
| `@pkmn/mods` 0.10.11 | 314 formes, 208 species |
| `@pkmn/mods` 0.10.15 and 0.11.0 | 349 formes, 231 species |
| upstream Showdown | 381 formes |
| PokeAPI `champions` dex | 254 species; 23 of them are not standard in `@pkmn` 0.11.0 and have no PokeAPI learnset |

Of those 23, the 10 sampled (Grumpig, Flygon, Zangoose, Kecleon, Regirock, Latias, Heatran, Cobalion, Dondozo, Tatsugiri) are standard upstream, so `@pkmn` is behind a roster update. 32 formes standard in `@pkmn` 0.11.0 have no PokeAPI Champions learnset (samples: Wigglytuff, Persian). Champions is a live game, so any build is a dated snapshot.

## 5. Source per field

"Base" is `@pkmn/dex` data for the game's generation. "Current" is what pkdex ships.

| game | types, base stats | abilities | move values | items present | species / moves present | learnsets | evolutions |
|---|---|---|---|---|---|---|---|
| Let's Go | Gen 7 base | none (mod rule) | Gen 7 base + mod (or `movechange` except Teleport) | PokeAPI item text rows (proxy) | mod or PokeAPI dex / learnset union | PokeAPI (shipped); mod adds events | mod prunes edges; PokeAPI 1 own row |
| BDSP | Gen 8 base, no overrides | Gen 8 base | Gen 8 base, no overrides | mod flags (battle items) or text proxy | mod / learnset union | PokeAPI; mod agrees | PokeAPI 9 rows; mod 22 entries |
| Legends: Arceus | Gen 8 base + 1 mod stat override | mechanic absent, no source says so (UNVERIFIED) | **none** | PokeAPI text proxy | mod or PokeAPI dex / learnset union | PokeAPI; mod agrees | PokeAPI 34 rows; mod 9 edges |
| Z-A, Mega Dimension | Gen 9 base; 3 mega overrides only upstream | mechanic absent, no source says so (UNVERIFIED); base data still lists an ability for all 49 `Future` megas | **none** (Gen 9 values are not Z-A values) | PokeAPI text proxy; Mega Dimension none | PokeAPI dex (or upstream) / learnset union | PokeAPI | PokeAPI 2 rows |
| Champions | Gen 9 base | Gen 9 base + mod | Gen 9 base + mod + PP rule | mod | PokeAPI dex is newer than `@pkmn` / mod or learnsets | PokeAPI or mod, both incomplete | not applicable (inference: no rows anywhere) |
| Colosseum, XD | Gen 3 resolved values | Gen 3 | Gen 3; Shadow moves PokeAPI only, no PP | **none** (14 and 21 wild held rows, shops not covered) | **none** for species; learnset rows are no guide | PokeAPI | **none** own rows |

Only a few methods carry a side game tag (the counts in section 3). Ordinary ones do not: Bulbasaur to Ivysaur is tagged `red-blue` only. Neither the shipped tags nor PokeAPI give a full "evolutions that work in this game" list; deriving one needs presence plus a rule.

Using Gen N base values for a side game is an assumption wherever no mod overrides them. The absence of an override is not proof that the game matches.

## 6. Dependency options

Installed: `@pkmn/dex` and `@pkmn/data` 0.10.11, `dex-types` 0.10.11, `types` 4.0.0. All are devDependencies and pkdex has no runtime dependencies, so consumers pay nothing.

| option | adds | gets | cost |
|---|---|---|---|
| A. Shipped PokeAPI only | nothing | learnsets, dexes, machines, tagged evolutions | no side game values, no BDSP national presence |
| B. `@pkmn/mods` | one package (124 MB unpacked, 0.11.0), `dex-types` | Let's Go, Champions | its `.d.ts` files import types from `@pkmn/sim`, which it does not declare (`skipLibCheck` is on) |
| C. B + `@pkmn/sim` | sim (46 MB, 0.11.0), `@pkmn/sets`, `@pkmn/streams`, `ts-chacha20` | adds BDSP, Legends: Arceus | a whole simulator for two mods |
| D. Showdown itself | `pokemon-showdown` npm (147 MB; deps `mysql2`, `preact`, `preact-render-to-string`, `sockjs`, `esbuild`, `ts-chacha20`) or pinned GitHub files | Z-A presence, learnsets, 3 stats; newer Champions from GitHub (the npm release, last modified 2026-07-28, was not compared) | a new source; the map limits sources to PokeAPI and `@pkmn`, so this needs a decision |

Version compatibility:

| version | `dex-types` / `types` | side game content |
|---|---|---|
| 0.10.11 (mods, sim) | 0.10.11 / 4.0.0, matches the lockfile; sim uses `sets` ^5.2.0 | older Champions (344 `FormatsData`, 59 learnset, 38 move entries differ from 0.11.0), no `gen8legends` pokedex, 34 BDSP move entries differ; Let's Go same |
| 0.10.15 | 0.10.15 / ^5.0.0; sim uses `sets` ^6.0.0 | Champions roster counts as 0.11.0; Let's Go, BDSP, Legends: Arceus data identical to 0.11.0 |
| 0.11.0 | 0.11.0 / ^5.0.0; outside the `^0.10.11` range | latest `@pkmn` |

- 0.10.15 is the newest version inside the current range. Moving `dex` and `data` to it avoids two copies of `dex-types`, and changes `types` 4 to 5. The upgrade was not built or tested.
- Mixing: 0.11.0 Champions data merged onto the installed 0.10.11 base resolves except one ability (Aura Guard). Against `@pkmn/sim` 0.11.0 base data, installed `@pkmn/dex` 0.10.11 lacks 1 species id, 1 ability and 4 items.
- Five mega abilities differ between 0.11.0 base data and shipped data (Absol-Mega-Z, Garchomp-Mega-Z, Lucario-Mega-Z, Golisopod-Mega, Baxcalibur-Mega).
- A merge with the real mod modules (running `init()`) was not tested.

## 7. Not checked

- Whether any side game value matches the game itself. All comparisons are source against source.
- `championsregmb` beyond its table sizes.
- Upstream Showdown's full Champions species list against PokeAPI's.
- Item presence quality of the text-row proxy.

## Gaps

| Data | Games affected | What was checked | Status | Found by |
|---|---|---|---|---|
| Move power, accuracy, PP and effects in game | Legends: Arceus | `@pkmn/sim` `gen8legends` has no moves table; PokeAPI `movechange` has 0 rows | reported | ticket 001 |
| Move values and cooldowns | Legends: Z-A, Mega Dimension | `@pkmn`, upstream `gen9legends`, PokeAPI move tables | reported | ticket 001 |
| Marker that abilities do not exist | Legends: Arceus, Legends: Z-A, Mega Dimension | mods, PokeAPI (only Let's Go has a mod rule) | reported | ticket 001 |
| Any battle data mod | Legends: Z-A, Mega Dimension | `@pkmn` packages (upstream Showdown has presence, learnsets, 3 stats) | reported | ticket 001 |
| Species presence | Colosseum, XD | PokeAPI dexes and game indices, `@pkmn`, Showdown `gen3colosseum` | reported | ticket 001 |
| Item presence | Colosseum, XD, Mega Dimension | PokeAPI game indices and item text, `@pkmn` mods | reported | ticket 001 |
| Evolution list | Colosseum, XD | PokeAPI, `@pkmn` | reported | ticket 001 |
| Shadow move PP and Shadow type effectiveness | Colosseum, XD | PokeAPI; `@pkmn` has no mod | reported | ticket 001 |
| Full list of evolutions that work per game | BDSP, Z-A, Mega Dimension (Let's Go and Legends: Arceus have partial mod pruning) | PokeAPI rows, mod pokedex entries | reported | ticket 001 |
| Wild held items | Let's Go, BDSP, Legends: Arceus, Z-A, Mega Dimension | PokeAPI `pokemonitem` | reported | ticket 001 |
| Encounters | BDSP, Legends: Arceus, Z-A, Mega Dimension, Champions | PokeAPI `encounter` | reported | ticket 001 |
| Complete item prices | All side games | PokeAPI `itemprice` (0 to 14 rows per game) | reported | ticket 001 |
| Item, move and ability text | Colosseum, XD, Mega Dimension; item and move text in Champions | PokeAPI flavour text tables | reported | ticket 001 |
| Champions learn method detail | Champions | PokeAPI (`train`), mod (`9M`) | reported | ticket 001 |
