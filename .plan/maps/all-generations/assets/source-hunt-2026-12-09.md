# Source hunt: where the missing data is kept

Written 2026-12-09 from six research agents (web search and page fetch only). The question was only where the data lives, not whether we can use or parse it. "Opened" means an agent fetched the page. "Search only" means it appeared only in search results. Bulbapedia returned 403 on every fetch, so every Bulbapedia item is search only. Fetches went through a summarising tool, so treat "opened" as a spot check. Licences are not checked.

One agent reported that a fetched TCRF page held text aimed at AI agents. It ignored it. Nothing here follows instructions from fetched pages.

## Best single places

| Place | Holds | Format |
|---|---|---|
| https://github.com/projectpokemon/za-textport (MIT) | Legends: Z-A raw datamine: personal table with egg groups, EV yield, base exp, abilities, learnsets, TMs; item data; ability and move arrays; English text | JSON and txt |
| https://github.com/kwsch/PKHeX `PKHeX.Core/Resources/byte/personal` | One personal table per game from Gen 1 to Z-A (catch rate, friendship, growth, gender, base exp, hatch cycles, abilities, egg groups). Includes `personal_bdsp`, `personal_gg`, `personal_la`, `personal_za` | binary |
| https://github.com/kwsch/PKHeX `PKHeX.Core/Resources/legality/wild` | Wild encounter tables for Gen 3 to Z-A: BDSP, Legends: Arceus, Scarlet/Violet with Tera and DLC, Z-A. `Legality/Encounters/Data/Gen3` also names Colosseum and XD files | binary `.pkl` plus C# |
| https://github.com/PekanMmd/Pokemon-XD-Code (GPL-2.0) | Colosseum and XD tool with JSON exports. XD moves (all 18 Shadow moves with values), XD species stats, base exp, base happiness, held items, catch rate, gender ratio | JSON and Swift |
| https://github.com/PokeAPI/pokeapi `data/v2/csv` | Item prices per version group, move and ability changelogs per version group, past stats, types and abilities, Colosseum and XD version groups | CSV |
| https://github.com/smogon/pokemon-showdown `data/mods` | Battle data per generation and per side game: `champions`, `gen8bdsp`, `gen7letsgo`, `gen1jpn`, `gen5bw1`, `gen6xy`, `gen7sm`, `gen3rs`, `gen3frlg` | TypeScript |
| https://github.com/pret (pokered, pokecrystal, pokegold, pokeemerald, pokefirered) | Gen 1 to 3 base stats, evolutions, learnsets, egg moves, growth tables, wild encounters (`pokeemerald/src/data/wild_encounters.json`) | assembly, C, JSON |

## By gap area

### 1. Legends: Arceus, Legends: Z-A, Mega Dimension
- Z-A raw dump: za-textport (above). Folders `Raw/`, `Scrubbed Data/`, `Trainers`, and 10 languages. `Raw/` has `personal_array.json` (4.7 MB, opened first 100 KB: EggGroup1, EggGroup2, EVYield, BaseEXPAddend, EXPGrowth, CatchRate, abilities, learnset, TMs, egg moves), `personal_waza_param_array.json`, `waza_array.json`, `item_data.json` (Price, Pocket, ItemType, no effect text), `tokusei_array.json` (abilities). `English/` has `moves.txt`, `items.txt`, `abilities.txt`, `personal.txt`, `species.txt`.
- Not confirmed: whether the dump includes Mega Dimension, and whether Mega entries carry real base exp. `BaseEXPAddend` was 0 in every entry seen.
- Mega base exp and EV values (HTML): https://www.dittobase.com/legends-za/pokedex/blaziken-mega (3 Atk, base exp 315). Moves (340) and items (534) lists: https://www.dittobase.com/legends-za/moves and `/items`. Serebii Mega list has base stats only: https://serebii.net/legendsz-a/megaevolutions.shtml.
- Other Z-A places: https://github.com/CPokemon/plza-text (search only), https://github.com/Xzonn/PokemonLZADatabase (a website built on za-textport), Smogon dump thread https://www.smogon.com/forums/threads/legends-za-data-dumps-adding-info-to-op.3772253/ and mechanics thread https://www.smogon.com/forums/threads/legends-z-a-mechanics-research.3772579/.
- Ogerpon Terastal: https://www.dittobase.com/scarlet-violet/pokedex/ogerpon-teal-mask-tera (3 Atk, base exp 275, egg group Undiscovered). Nothing found for Ogerpon in Z-A.
- Legends: Arceus: text dump https://github.com/CPokemon/pla-text (opened), derived tables https://github.com/shacortes/project-arceus (TSV: item effects, move effects, 1,276-row personal table, no game files), moves and items lists at https://www.dittobase.com/legends-arceus and https://serebii.net/legendsarceus/attacks.shtml. Dumper tool: https://github.com/kwsch/pkNX (supports LGPE, SwSh, LA; dump-only for SV and Z-A). Datamine thread (search only): https://bulbagarden.net/threads/the-pokemon-legends-arceus-datamine-thread.291092/. PKHeX `personal_la` holds the species table.
- Not found: a raw Legends: Arceus personal, waza or item dump, per-species effort levels, egg groups (the game has no breeding, but no source says so).

### 2. Colosseum and XD
- https://github.com/PekanMmd/Pokemon-XD-Code: `JSON/XD/Moves raw.json` (21 fields per move, 247 KB, all 18 Shadow moves, type stored as a number), `JSON/XD/Pokemon Stats raw.json` (1.6 MB, about 26 fields; no egg group or EV yield field). `JSON/Colosseum` has name lists only. Source structs: `Objects/struct tables/TypesTable.swift` reads an 18x18 type table with no Shadow, `XDStoredShadowData.swift`, `CMStoredShadowData.swift`.
- https://github.com/TeamOrre/xd-decomp (XD decompilation, no assets). No Colosseum decomp found.
- Almar's Guides, ROM-mined HTML lists for both games (stats in 10 pages, Shadow Pokémon, items, TMs, moves in 9 pages, abilities, natures): https://almarsguides.com/retro/walkthroughs/gamecube/games/pokemoncolosseum/misc/lists/shadow-moves/ and `.../pokemonxd/...`.
- Serebii XD: https://serebii.net/xd/shadow-attacks.shtml, `/xd/pokemon.shtml`, `/xd/items.shtml`, `/xd/tms.shtml`.
- Smogon guide (prose on the Shadow type and counts): https://www.smogon.com/ingame/guides/colosseum_xd_mechanics_guide.
- PKHeX `Encounters3Colo*.cs` and `Encounters3XD*.cs` hold Shadow rosters (not opened).
- Shadow Rush power disagrees: 90 in Bulbapedia, Serebii and Almar's; 100 in veekun and Dragonfly Cave.
- Not found: per-species egg groups (the games have no breeding), Shadow type effectiveness as game data, EV yields, item descriptions, ability text.

### 3. Gen 1 and 2, Let's Go, effort systems, Japanese Blue
- Gen 1 and 2 stat experience: no table exists. The defeated species gives its base stats. Sources are the base stat files in pokered and pokecrystal `data/pokemon/base_stats` (assembly, one file per species).
- pokecrystal base stats carry gender ratio, catch rate, base exp, hatch cycles, growth rate and egg groups. Base happiness is an unlabeled byte. pokered carries catch rate, base exp, growth rate. Gen 2 gender rule: female if the Attack DV is at or below the species threshold.
- Let's Go awakening values: no per-species data found. Serebii explains them as candy rules only (https://serebii.net/letsgopikachueevee/stats.shtml).
- Japanese Blue, Blizzard and Swift: Showdown `data/mods/gen1jpn/moves.ts` sets Blizzard secondary chance 30 and Swift accuracy 100. These say "Japanese releases", not Blue by name. https://github.com/Narishma-gb/pokegreen is a Red and Green disassembly only. TCRF version differences page: https://tcrf.net/Pok%C3%A9mon_Red_and_Blue/Version_Differences (search snippets only).
- Let's Go raw data: PKHeX `personal_gg`, pkNX, Showdown `gen7letsgo` (partial overrides). Gist script that converts a datamine into `learnsets.ts`: https://gist.github.com/HoeenCoder/330a9533ad392c6ba4107172be05e65e. TCRF prototype learnsets (partial, May 2018, search only).
- Not found: Let's Go items data, a Japanese Blue disassembly.

### 4. Items and per-game history
- https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv: `item_prices.csv` (buy and sell per version group), `item_flavor_text.csv`, `item_pockets`, `item_fling_effects`, `move_changelog.csv` (power, pp, accuracy, priority, target, effect per version group, covers changes inside a generation), `move_effect_changelog`, `ability_changelog`, `pokemon_stats_past.csv`, `pokemon_types_past.csv`, `pokemon_abilities_past.csv`, `berries.csv`, `growth_rates.csv`.
- https://pokeapi.co/api/v2/move/high-jump-kick shows `past_values` per version group.
- veekun CSVs: https://github.com/veekun/pokedex/tree/master/pokedex/data/csv (move_changelog, ability_changelog, item_flavor_text, item_pockets; listing truncated).
- PKHeX text files `Resources/text/items/gen1` to `gen4` (item names per generation).
- Bulbapedia pages (search only, HTML tables): Natural Gift (move) and Fling by generation, List of Pokémon by catch rate and by base friendship, Egg cycle, Experience, List of modified moves (marked incomplete). Serebii per-generation attackdex pages (search only). A PokeBase answer lists X/Y move renames: https://pokemondb.net/pokebase/163198/what-moves-changed-names-in-xy.
- PKHeX personal tables per game are the raw home of catch rate, friendship, growth, gender, base exp and hatch cycles per game (not decoded).
- Not found: a clean per-generation effect-text dataset, a rename-history dataset, per-generation height, weight or hatch-cycle history in any structured form.

### 5. Encounters and wild held items
- PKHeX `Resources/legality/wild` (above). Files seen: Gen 3 `encounter_r, s, e, fr, lg`; Gen 4 `encounter_d, p, pt, hg, ss`; Gen 6 `encounter_x, y, or, as`; Gen 8 `encounter_bd, sp, bd_underground, sp_underground, la` plus Sword/Shield files; Gen 9 `wild_paldea, fixed_paldea, gem_paldea, gem_kitakami, gem_blueberry, outbreak_paldea, encounter_za, hyperspace_za`. Built for legality checks, so rates and conditions may be dropped.
- Static, gift and trade: `PKHeX.Core/Legality/Encounters/Data/Gen8` and `Gen9` C# files, and trade name text in `Resources/legality/gen9` and `gen9a`.
- https://github.com/kwsch/pkNX is the likely upstream dumper. https://github.com/pret/pokeemerald `src/data/wild_encounters.json` holds Emerald.
- Legends: Arceus spawns (HTML, complete-looking): https://altissimo1.github.io/Supplementary-Series/Legends/Legends-Arceus/index.html. BDSP pages by the same author, with wild held item notes: https://altissimo1.github.io/Main-Series/Sinnoh-Locations/trophy-garden.html (search only). BDSP Grand Underground sheet: https://docs.google.com/spreadsheets/d/1ttK1EPd7gKltKcW_W7EAG-tfFGj8PXVH7rtSXXJy5is.
- Scarlet/Violet spawn chances only (no locations): https://gist.github.com/WitherredAway/6526c45006956f48043ad061ebcc5ce3. Smogon leaks thread (search only): https://www.smogon.com/forums/threads/scarlet-violet-leaks-thread-data-mechanics.3709515/. Z-A wild pages (search only): https://www.serebii.net/legendsz-a/wildpokemon.shtml.
- Wild held items: https://serebii.net/brilliantdiamondshiningpearl/holditems.shtml (opened, per species with percentages, no version split), Bulbapedia Wild held items (search only), pret disassemblies for Gens 1 to 3. No ready JSON or CSV for Gens 1 to 4.
- Randomizer formats read encounters and held items from ROMs: https://upr-fvx.github.io/universal-pokemon-randomizer-fvx/wikipages/structure.html (search only).
- Not found: a Z-A datamine repo for encounters, Pokémon Champions encounters.

### 6. Champions
- https://github.com/smogon/pokemon-showdown/tree/master/data/mods/champions (opened): `abilities.ts, conditions.ts, formats-data.ts, items.ts, learnsets.ts (about 378 KB), moves.ts, rulesets.ts, scripts.ts`. Not checked: whether the 1.3.0 species are in it.
- https://github.com/otterlyclueless/pokemon-champions-data (JSON, derived from Showdown, April 2026, 3 commits; abilities 191, items 583, learnsets 258, moves 900, pokemon 258). Likely stale. No egg groups.
- https://serebii.net/pokedex-champions/ (about 254 names, no changelog). https://op.gg/pokemon-champions/abilities (315 abilities with carriers).
- Bulbapedia Champions learnset pages (search only): https://bulbapedia.bulbagarden.net/wiki/Category:Pok%C3%A9mon_learnsets_(Champions), with user tracker pages `/wiki/User:Oneofthosedf/Champions11` and `Champions13`.
- Google Sheets: one opened (about 100 rows, change sheet, no version): https://docs.google.com/spreadsheets/d/1hgUj4OkwcCvlOTWH23ZW_SwE0t5FmoF0vss-U8wNimA. Four more (search only): `.../1bTueTXC5bj8lXPTYSn_hfzPUbBbBB_dXY9J893i3R2o`, `.../1MAZycgXKn8HNULi-DITE9rkHAF2d93kF6Wt9b_0YRwU`, `.../1_5AwZ24dPu3-5m5yOyIO4OTPmW9OwIWXXzZ5IJZkj4c`, `.../1qIplFdrzRqHl91V7qRBtsb9LuC1TYW--TFoNlTDvpbA` (one credited to a datamine by slp32).

### 7. Brilliant Diamond and Shining Pearl
- Showdown `data/mods/gen8bdsp`: `abilities.ts` is only 9 `isNonstandard` overrides, `pokedex.ts` about 22 overrides, `learnsets.ts` probably full (not opened).
- PKHeX `personal_bdsp` (personal table including abilities, not parsed). `EvolutionTree.cs` loads `evos_bs.pkl` for BDSP evolutions. That file was not located. pkNX does not list BDSP.
- Smogon BDSP data dump threads (search only, fetches 404): https://www.smogon.com/forums/goto/post?id=9029565.
- No standalone BDSP ability or learnset dump found on GitHub.

## The Feebas question (ticket 057)
- PokeAPI has both a BDSP level-up row with min beauty 170 (row 704) and a BDSP trade row holding item 537, Meteorite (row 705). Verified in the CSV.
- Showdown `gen8bdsp/pokedex.ts` says Milotic: "trade holding Prism Scale or level-up with high Beauty". No Meteorite.
- PokemonDB Milotic page says "(trade holding Prism Scale, or level up with max Beauty)".
- Serebii has nothing on BDSP. Search snippets say beauty level-up and do not confirm Prism Scale in BDSP.
- No source mentions Meteorite. None of these is authoritative for BDSP. The place that would settle it is PKHeX `evos_bs.pkl`.
- Our `exceptions/evolution-source-errors.json` reason says the games evolve Feebas by trading with Prism Scale. Showdown also says that, but nothing authoritative confirms it for BDSP, so reword it when the issue is filed.

## Best bets to follow up
1. PKHeX `Resources/byte/personal` and `legality/wild`: the widest single source for per-game species data and encounters from Gen 1 to Z-A.
2. za-textport: the only readable raw Z-A dump found.
3. PekanMmd/Pokemon-XD-Code: the only structured Colosseum and XD data found.
4. PokeAPI and veekun changelog CSVs: already near what the build uses, with more history than the build reads.
5. Showdown `champions` and `gen8bdsp` mods: cheap to check against the 1.3.0 species and the BDSP Feebas rule.

## Follow-up checks (same day)

### Feebas in BDSP, from PKHeX
- `PKHeX.Core/Resources/byte/evolve/evos_bs.pkl` (3,150 bytes) lists exactly one Feebas evolution: `LevelUpBeauty`, argument 170, into Milotic (350). No trade of any kind. It is also the only beauty record in the whole BDSP table.
- Decoding was checked against Eevee (Leafeon, Glaceon, Jolteon, Vaporeon, Flareon, Espeon, Umbreon) and Pichu, which all match known BDSP evolutions.
- No record in the table uses argument 537. The 11 `TradeHeldItem` records use items for the Deep Sea items, Dragon Scale, Up-Grade, Dubious Disc and the King's Rock lines.
- So PKHeX supports PokeAPI row 704 (beauty 170) and has nothing like row 705 (trade holding item 537).
- The agent also said item 537 is Prism Scale in PKHeX's item list. That compares two different numbering systems. PokeAPI's items.csv names 537 `meteorite` and 580 `prism-scale`, which I checked. Treat the "mislabeled Prism Scale" guess as unproven.
- Showdown's "trade holding Prism Scale" note for Milotic is therefore not backed by PKHeX for BDSP either. Our `exceptions/evolution-source-errors.json` reason repeats it and should be reworded.

### Champions learnsets, from the Showdown mod
- The installed `@pkmn/mods` 0.11.2 champions build and upstream `data/mods/champions` have identical key sets (288 learnset keys, 1,361 formats-data keys). Nothing is newer upstream.
- Of the 67 formes the build reports with no champions learnset: 49 have their own non-empty learnset in the mod (all 23 species added in 1.3.0, plus 26 older species and base formes, each with `9M` sources). 13 have no entry of their own and inherit the base species' learnset in Showdown. 5 have an empty entry (greninja-bond, polteageist-antique, sinistcha-masterpiece, vivillon-fancy, tatsugiri-stretchy) and their base species have learnsets.
- All 23 species added in 1.3.0 have 37 to 83 moves in the mod.
- So the data exists for the 49 formes and the other 18 take their base species' learnset. The gap in the build reads as "the build does not use the mod's champions learnsets", not "no source". This was not checked in the build code. Area 9 of the final gap report should be reread with that in mind.
