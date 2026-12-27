# Older-game and transfer moves: sources and sizes

Answers [ticket 003](../tickets/003-learnset-sources.md). Measured 2026-12-27.

## Short answer

| Source | Rows that do not already ship | Allowed |
|---|---|---|
| Dream World (`5D`) | 702 new source marks; 70 moves the forme has in no Gen 5 group | yes (@pkmn, MIT) |
| Transfer (`7V`, `8V`) | 15,149 new source marks; 3,978 moves the forme has in no group of that generation | yes (@pkmn, MIT) |
| Pre-DLC states | 63, 248 and 75 rows differ from the final state; 30,022 to 38,860 rows each if shipped whole | yes (`@pkmn/mods`, MIT) |
| Z-A alpha moves | 513 formes, one move each; the move is already in the forme's `legends-za` learnset in all 513 | yes (PKHeX, ADR 0005) |
| Pokéwalker moves | 511 forme and move pairs; 6 moves the forme lacks in `heartgold-soulsilver` | yes (PKHeX, ADR 0005) |

So an allowed source gives both Alpha and Pokéwalker moves. This changes the finding of [ticket 058](../../all-generations/tickets/058-fortelle-learnsets-source.md), which knew only the unlicensed Fortelle.

## How it was measured

- "Shipped" is a full offline build of this branch (`5b6ef49`) from the source cache: `bun run build --offline --out <scratch>`. It holds 780,725 learn entries, borrowed copies included, in 11,710,879 bytes of learnset files.
- `@pkmn/dex` and `@pkmn/mods` are 0.11.2, the pinned versions in `manifests/source-manifest.json`.
- PKHeX files were read at pkdex's pin, `cd20cbed02fb817663cd52ee711418a5d4563a4c` (`scripts/history/pkhexSource.ts`).
- A forme and move pair counts once per source mark, however many codes it has.
- Sizes are a bare `forme -> [move IDs]` JSON, minified and gzipped. They are lower bounds: the final shape is [ticket 011](../tickets/011-learnset-shape.md)'s.

## Dream World and transfer marks

`D` means Dream World (only `5D` is valid). `V` means Virtual Console or Let's Go transfer (only `7V` and `8V`). Source: the `MoveSource` comment in `@pkmn/sim`, `build/cjs/sim/dex-species.d.ts`. Rows come from the Gen 9 table of `@pkmn/dex` (`Learnsets`). All of them map to a pkdex forme and move.

pkdex ships none of these marks. Most of the moves do ship under another method or group, so the table counts both ways.

| Mark | Pairs | Formes | Forme lacks the move in that generation | ...and no earlier stage has it | Forme lacks it in every group |
|---|---|---|---|---|---|
| `5D` | 702 | 232 | 70 | 54 | 14 (6 with earlier stages) |
| `7V` | 10,517 | 251 | 2,889 | 2,741 | 0 |
| `8V` | 4,632 | 173 | 1,089 | 1,001 | 3 |

| Mark | All pairs, minified / gzip | Only those missing in that generation |
|---|---|---|
| `5D` | 11,093 / 3,660 B | 1,621 / 665 B |
| `7V` | 119,338 / 10,368 B | 33,400 / 3,682 B |
| `8V` | 54,731 / 6,057 B | 14,350 / 2,803 B |

- A mark names a generation, not a version group. Ticket 011 has to say which groups carry it.
- Transfers from Gen 3 to 6 have no marks of their own. @pkmn keeps the older generation's code instead, so pkdex can already work them out.

## Pre-DLC states

`gen9predlc`, `gen9dlc1` and `gen8dlc1` in `@pkmn/mods` each hold a whole learnset table, not a set of changes. Only codes of the state's own generation were counted (`L`, `M`, `E`, `T`, `R`; event codes left out). The comparison is with the shipped final group.

| Mod | Formes | Rows | Same forme, move, method and level ships | Move ships under another method | Level differs | Pair not in the final group | Final rows of these formes whose move the mod lacks |
|---|---|---|---|---|---|---|---|
| `gen9predlc` (vs `scarlet-violet`) | 545 | 30,022 | 29,959 | 57 | 0 | 6 | 3,206 |
| `gen9dlc1` (vs `scarlet-violet`) | 664 | 38,860 | 38,612 | 229 | 0 | 19 | 2,225 |
| `gen8dlc1` (vs `sword-shield`) | 594 | 33,969 | 33,894 | 10 | 4 | 61 | 587 |

| Mod | Whole state, minified / gzip | Only pairs not in the final group |
|---|---|---|
| `gen9predlc` | 420,600 / 53,535 B | 261 / 159 B |
| `gen9dlc1` | 538,802 / 68,918 B | 507 / 277 B |
| `gen8dlc1` | 470,019 / 62,158 B | 991 / 222 B |

- What a pre-DLC state mostly says is which moves did not exist yet (the last column). A list of additions cannot show that; a whole state can.
- Skipped keys: 1 in `gen9predlc` (`vivillonpokeball`), 73 in `gen9dlc1` (CAP entries and `vivillonpokeball`, going by the first eight).
- Unverified: which game patch each mod matches, and whether its tables are complete and right. The mods are simulator reconstructions. Why methods differ was not broken down.

## Z-A alpha moves

- Source: `PKHeX.Core/Resources/byte/personal/personal_za`, field `AlphaMove` (offset `0x4E`, row size `0x50`, from `PersonalInfo9ZA.cs`). The move number equals PokeAPI's move ID.
- 593 table rows are present and have a move. 513 pkdex formes map to a row through `tables/za-textport-formes.json`. The other 95 rows have no forme in that map: they are form numbers of Keldeo, Genesect, Greninja, Vivillon and its earlier stages, the Flabébé line, Furfrou and a few others.
- 83 different moves. All 513 are already in that forme's shipped `legends-za` learnset. So the new fact is only which move is the alpha move.
- Size: 12,770 B minified, 3,605 B gzip.
- pkdex reads Z-A's table from za-textport, not from PKHeX. No key of za-textport's `personal_array.json` holds an alpha move, so this needs a new read of `personal_za`.
- 593 matches the forme count ticket 058 found for Fortelle's alpha table. The moves themselves were not compared.

## Pokéwalker moves

- Source: `PKHeX.Core/Resources/legality/wild/Gen4/encounter_walker4.pkl`, 1,944 bytes: 162 slots of 12 bytes (species, level, gender, four moves). Layout from `EncounterStatic4Pokewalker.cs`.
- 599 move entries, 511 distinct forme and move pairs, 118 formes. All map. Form is always 0, per the same file.
- Against `heartgold-soulsilver`, 6 pairs are missing: Pikachu with Fly, Surf, Flail, Volt Tackle and Fake Out, and Munchlax with Self-Destruct. Only one of the 6 (Pikachu with Fly) is missing in every group and earlier stage.
- Size: 7,163 B minified, 2,552 B gzip.
- These are the moves a walked Pokémon arrives with, so they fit an encounter as well as a learn method. The build has no Pokéwalker data (no "walker" in `scripts/`), so species, level and gender per slot are a gap too. Worth passing to [ticket 005](../tickets/005-unread-game-files.md) or [012](../tickets/012-places-encounters-prices.md).

## Licence and other sources

- [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) allows PKHeX's personal tables and encounter tables, as numbers and IDs. Both reads fit. Its list of what is taken does not name moves in so many words, so ticket 011 may want one line added.
- PokeAPI has no alpha or Pokéwalker learn method: neither is in the build's `learn-methods.json`.
- Legends: Arceus: no alpha-move field was found in PKHeX's `PersonalInfo8LA.cs`. Whether Arceus alphas have a fixed extra move at all is **unverified**.
- `pret/pokeheartgold` has Pokéwalker code but is not on ADR 0005's list and GitHub reports no licence for it. It was not needed.
- Fortelle stays out: no licence.
