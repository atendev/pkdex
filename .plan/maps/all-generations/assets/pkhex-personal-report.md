# PKHeX personal tables integration report

Source: kwsch/PKHeX, commit `cd20cbed02fb817663cd52ee711418a5d4563a4c`, directory `PKHeX.Core/Resources/byte/personal`. Fetched 2026-12-09 into a clean directory, read as untrusted data.

## Licence

`LICENSE` at the repository root is plain GNU GPL version 3 text, sha256 `ccb349b4132ed7737f25e5adebfe61f3d52dca33708df1e50352320438d1d4c2`. `PKHeX.Core.csproj` declares `GPL-3.0-or-later`. The README names no extra terms for the personal tables, and the only third-party notes there are for QR code generation and shiny sprites, which are not read. No surprise.

pkdex takes numeric facts from game tables. No PKHeX code and no PKHeX file is copied, shipped or kept: the cache holds a numbers-only extract. `NOTICE` and `LICENSE-DATA` carry the notice and the licence text. The treatment of each licence is in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md) and is not legal advice.

## What the source holds

22 binary tables, one per game: `rb`, `y`, `gs`, `c`, `rs`, `e`, `fr`, `lg`, `dp`, `pt`, `hgss`, `bw`, `b2w2`, `xy`, `ao`, `sm`, `uu`, `gg`, `swsh`, `bdsp`, `la`, `sv`. Layouts are read from the pinned `PersonalInfo*.cs` files, and only the offsets are kept in `scripts/history/pkhexSource.ts`. The extract fails on a length that is not whole rows, a code out of range in a row in use, or a forme list that runs past the table.

No table exists for: Red/Green and Blue (Japan), Colosseum, XD (the XD-Code step), Legends: Z-A and Mega Dimension (za-textport), and Champions. FireRed and LeafGreen have two tables that differ in Deoxys only, so the FireRed table stands for the group.

| Generation | Fields read |
|---|---|
| 1 (`rb`, `y`) | types (Gen 1 codes), base stats (one Special, copied to both), catch rate, base experience, growth. No gender, hatch, friendship, egg groups or effort. |
| 2 (`gs`, `c`) | adds Special Attack and Defense, gender, hatch cycles, egg groups. Friendship is not in the table. Effort is stat experience in these games, so there is no yield. |
| 3 | adds effort yield, friendship, ability slots 0 and 1. |
| 4 | adds forme pointers. |
| 5 (`bw`, `b2w2`) | adds the hidden ability and weight. Height is stored in decimetres there, so it is not read. |
| 6 to 9 | adds height, weight and, from Generation 8, 16-bit ability numbers. |

## Mapping

`tables/pkhex-formes.json` maps 1,280 pkdex formes to a national number and form index, lists 49 formes the tables have no row for (Gigantamax and similar battle states), and lists 19 `unread` entries: rows that repeat another forme's values (12 Totem formes' ability slots, 2 Zen forme ability slots, the Generation 3 Deoxys row, 4 gender-forme species whose default row is one sex). `tables/pkhex-abilities.json` maps the games' ability numbers to ids. The numbers differ from PokeAPI's from 299 on, and the four Embody Aspect abilities are 301 to 304. The build check `pkhex:forme-map` fails on a roster forme that is neither mapped nor listed, a species number mismatch, an ability number with no id, or a FireRed and LeafGreen difference outside Deoxys.

## Field mapping

| pkdex field | Table field | Result |
|---|---|---|
| `forme.types`, `forme.baseStats` (history) | type codes, base stats | Agree with `@pkmn` and PokeAPI everywhere they are read, apart from the Deoxys cartridge rows (unread) |
| `forme.abilities` (history) | ability numbers | Filled for Legends: Arceus (279 formes). Compared with `@pkmn` and PokeAPI where the group's abilities mechanic is `present` |
| `forme.evYield` (history) | effort bits | Filled for Let's Go (188) and Legends: Arceus (279), and 4 top-level formes. Compared with PokeAPI at the first group of each game |
| `species.eggGroups` (history) | egg group codes | Filled for Let's Go (153) and Legends: Arceus (242) |
| `forme.height`, `forme.weight`, `forme.baseExperience` | height, weight, base experience | New history fields. Filled where no value existed (4 top-level height, 4 base experience) and compared with the snapshot at Scarlet and Violet |
| `species.catchRate`, `baseFriendship`, `growthRate`, `hatchCycles`, `genderRatio` | same | New history fields, compared with the snapshot at Scarlet and Violet |

The mechanics table cells for effort yield in Let's Go and Legends: Arceus, and abilities in Legends: Arceus, are not flipped to `present`: Let's Go and Legends: Arceus table rows are copies of earlier games' values for species the game did not change, so a table row alone does not prove the mechanic in play. The fields are filled, and the report's mechanics lines still say `not-in-sources`.

## Before and after (build report `missing`)

`no-source` falls from 12,055 to 10,902, 1,153 fewer. The other two codes are unchanged (`did-not-exist` 21,870, `none-in-this-game` 5,793).

| Field | Group | Before | After |
|---|---|---|---|
| `forme.abilities` | `legends-arceus` | 279 | 0 |
| `forme.evYield` | `legends-arceus` | 279 | 0 |
| `forme.evYield` | `lets-go-pikachu-lets-go-eevee` | 188 | 0 |
| `forme.evYield` | top level | 4 | 0 |
| `species.eggGroups` | `legends-arceus` | 242 | 0 |
| `species.eggGroups` | `lets-go-pikachu-lets-go-eevee` | 153 | 0 |
| `forme.baseExperience` | top level | 53 | 49 |
| `forme.height` | top level | 4 | 0 |

Still `no-source` in the groups with a table: effort yield of Generation 1 and 2 (no field in the table, 1,106 cells over `red-blue`, `red-green-japan`, `blue-japan`, `yellow`, `gold-silver` and `crystal`), the abilities of Generations 3 to 5 in the groups where the mechanic has no `present` state, and the 49 Z-A Megas' base experience.

## Disagreements

Types and base stats: no disagreement. Disagreements with `@pkmn` and PokeAPI are 736 entries in `exceptions/history-conflicts.json`, all won by the table (ADR 0005):

| Field | Entries | Note |
|---|---|---|
| `baseFriendship` | 430 | The snapshot holds PokeAPI's 70 where Scarlet and Violet's table holds 50 |
| `baseExperience` | 255 | Scarlet and Violet table against the snapshot: 90 differ by 1, the others by up to 68, and 251 of the 255 are higher in the table |
| `abilities` | 17 | 16 are a hidden slot `@pkmn` leaves out: Pumpkaboo and Gourgeist small and large sizes (Insomnia, X and Y and Sun and Moon), Vivillon Fancy (Friend Guard, four groups) and the four Tapus (Telepathy, Sun and Moon). The 17th is Basculin Blue-Striped slot 0 (Rock Head, where `gen5bw1` has Reckless) |
| `catchRate` | 13 | Rayquaza's 3 against PokeAPI's 45, and similar |
| `evYield` | 10 | Watchog Attack 1 against 2 in Black and White, and Attack and Special Attack (and Speed for Lilligant) swapped for the Hisuian Braviary, Lilligant and Samurott and for Ursaluna Bloodmoon at Scarlet and Violet |
| `hatchCycles` | 6 | Poltchageist family 20 against 50 |
| `growthRate` | 3 | Dipplin and others |
| `height`, `weight` | 1 each | Ursaluna Bloodmoon 2.7 against 2.4 m, Okidogi 92.2 against 92 kg |

Every entry names the table, commit, file, row and both values.

## Left open

- A table row for a game that kept an earlier game's values is a copy: the Let's Go Kanto rows match Ultra Sun and Ultra Moon, and the Legends: Arceus rows of the Hisui formes repeat the base species' ability slots. They are read as the game's own values, as the table holds them.
- The `evYield`, `abilities` and `hiddenAbilities` mechanics cells for those groups stay `not-in-sources` (see above), and the Legends: Arceus hidden ability marker is untouched.
- The four Tapus' hidden slot (Telepathy) now shows in Sun and Moon and Ultra Sun and Ultra Moon because the table holds it, and `@pkmn` omits it and does not flag it unreleased. The hidden slot was never obtainable in those games, and ticket 004 rule 6 says such a slot ships marked unreleased. The build does not set `hiddenAbilityUnreleased` from the table, so the mark is missing. This is the user's or ticket 004's call.
- Z-A is not read from PKHeX.
- The Gen 2 friendship and Gen 1 gender, friendship and hatch values are not in the tables.
- The ability number mapping for numbers from 299 on is correct for the games PKHeX covers. A Z-A ability number needs the same care when the Z-A rows are checked against it.
- PKHeX `wild` (step 2), Pokemon-XD-Code (step 3) and pret (step 4) are not integrated.
