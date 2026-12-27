# Size of places, raids, shops, pickups and trainers (ticket 018)

Measured 2026-12-27. Rows are approximate records in ticket 012's shapes, not build output.

## Method

- Bulbapedia: 1,899 pages, being every main-space page that embeds a catch, item list, shop, trainer or party template, plus a few named pages. Read through the MediaWiki API, 5 s apart.
- PKHeX `cd20cbe` wild files and C# tables, za-textport `0eb14d7` `Trainers/trainers_pretty.txt`, PokeAPI `acf7a9d` location list.
- Size: rows as compact JSON, one file per group (forme, item, shop, location), tarred, gzip -9. Location and move names from PKHeX are placeholders of similar length, so expect roughly ±25%.
- The scripts were throwaway and are not committed.

## Rows and size

| Kind | Rows | Files | Raw KiB | gzip KiB |
| --- | --- | --- | --- | --- |
| `SpecialEncounter` (PKHeX C#, one row per source line) | 2,322 | 817 | 227 | 26 |
| `Raid` | 7,547 | 1,369 | 1,783 | 86 |
| `EventOutbreak` (one row per game) | 18,890 | 120 | 4,027 | 137 |
| `WildPlace`, Paldea | 6,164 | 525 | 1,053 | 52 |
| `WildPlace`, Hisui | 1,626 | 216 | 369 | 23 |
| `WildZone`, Z-A | 952 | 333 | 154 | 14 |
| `WildZone`, Pokéwalker (162 slots, two games) | 324 | 118 | 62 | 6 |
| `Shop` (10,203 stock lines) | 749 | 287 | 608 | 50 |
| `ItemPickup`, found on the ground | 18,947 | 1,314 | 1,359 | 148 |
| `ItemPickup`, gifts and other item list rows | 10,962 | 1,248 | 748 | 97 |
| Trainers: location tables | 9,476 | 608 | 1,838 | 202 |
| Trainers: party blocks (bosses, repeated on character pages) | 6,533 | 513 | 3,594 | 411 |
| Trainers: Z-A (3,557 trainers, 8,005 Pokémon) | 3,557 | 3,557 | 1,490 | 173 |

- Without trainers: about **540 KiB** gzip, or 640 KiB if the gift rows ship too.
- Trainers: about **790 KiB** gzip. This is an upper bound, because a boss team on both a location page and a character page is counted twice.

Source counts match ticket 012: Tera 700 (454, 133, 113), event 174, seven-star 56, Sword and Shield event raids 1,171 and 1,179, dens 2,156 and 2,151 (1,447 and 1,444 after merging den numbers), Max Lair 273, outbreaks 12,636 (9,445 after merging places, 75 places).

Not measured, all small or outside this ticket. Known counts: Champions Victory Point shop (159 item cells), Champions lineup and tutorial teams (10 choices and 5 more for each, about 60 rows), Arceus item records (90 items and 43 recipes), the Grand Underground level table (9 rows: 1 to 8 badges and Elite Four), and Omega Ruby and Alpha Sapphire hole-filling rows (1,360 `entryoras` rows are the ceiling). **Gap, not counted:** `ShadowPokemon.places`, `Forme.events` additions, price values, and the Sun, Moon and Diamond and Pearl hole-filling rows.

## Page coverage

Locations in PokeAPI's list whose name matches a Bulbapedia page, and what that page holds. A missing match can be a town with nothing or a different page title.

| Region | Locations | Page | Item list | Shop | Trainers | Catch rows |
| --- | --- | --- | --- | --- | --- | --- |
| Kanto | 96 | 78 | 72 | 15 | 64 | 71 |
| Johto | 67 | 56 | 55 | 13 | 35 | 49 |
| Hoenn | 110 | 86 | 81 | 21 | 57 | 79 |
| Sinnoh | 128 | 91 | 82 | 19 | 66 | 69 |
| Unova | 122 | 87 | 84 | 21 | 76 | 68 |
| Kalos | 106 | 62 | 60 | 17 | 46 | 48 |
| Alola | 101 | 84 | 83 | 22 | 66 | 70 |
| Galar | 92 | 86 | 81 | 20 | 38 | 81 |
| Hisui | 89 | 86 | 45 | 2 | 19 | 81 |
| Paldea | 84 | 79 | 69 | 39 | 62 | 58 |
| Orre | 18 | 16 | 16 | 7 | 16 | 0 (no wild) |

- Paldea: 50 pages have `Catch/entry9` rows and 36 have special rows. Ticket 012 said 53. The 27 locations without rows are towns, bases, shrines and plazas.
- Hisui: 83 pages have `Catch/entryla` rows. The 9 locations without are camps, arenas, the temple, `hisui-turnback-cave` and `space-time-distortion`.
- Legends: Z-A: 43 pages have zone rows (ticket 012 said 57), 16 have item list rows.
- Pages with ground items per game run from 14 (Colosseum) and 16 (Z-A) to 112 (Omega Ruby, Alpha Sapphire).

### Per game

Pages that hold at least one row for the game. Gift pages are item list rows split off as gifts. Wild pages count only the `WildPlace` and `WildZone` rows measured here.

| Game | Ground item pages | Gift item pages | Wild pages |
| --- | --- | --- | --- |
| Red, Blue, Yellow | 36 | 30 | - |
| Gold, Silver | 78 | 57 | - |
| Crystal | 81 | 64 | - |
| Ruby, Sapphire | 63 | 47 | - |
| Emerald | 72 | 47 | - |
| FireRed, LeafGreen | 75 | 41 | - |
| Colosseum | 14 | 12 | - |
| XD | 19 | 10 | - |
| Diamond, Pearl | 85 | 57 | - |
| Platinum | 87 | 58 | - |
| HeartGold, SoulSilver | 108 | 81 | - |
| Black, White | 62 | 62-63 | - |
| Black 2, White 2 | 74 | 71 | - |
| X, Y | 67 | 69 | - |
| Omega Ruby, Alpha Sapphire | 112 | 68 | - |
| Sun, Moon | 73 | 67 | - |
| Ultra Sun, Ultra Moon | 82 | 76 | - |
| Let's Go | 55 | 43 | - |
| Sword, Shield | 85 | 64 | - |
| Brilliant Diamond, Shining Pearl | 103 | 56 | - |
| Legends: Arceus | 37 | 28 | 83 |
| Scarlet, Violet | 44 | 69 | 50 |
| Legends: Z-A | 16 | 23 | 43 |

**Gap:** shops and trainers have no per-game count. Shop tables do not name the game, and trainer tables often omit it (see "Found on the way"). Special encounters, raids and outbreaks come from PKHeX files, so page coverage does not apply to them.

## Ticket 012's checking list

| Item | Result |
| --- | --- |
| Page coverage per game | Answered above for ground items, gifts and wild rows. Shops and trainers: **gap**, by region only |
| Shaking grass | Answered. Sun to Ultra Moon pages carry special-method rows: 87 across 16 pages (rustling grass, tree and bush, shadows, splashes, berry piles) |
| Grand Underground 0-badge and National Pokédex levels | Answered: there is no 0-badge row and no National Pokédex level row. The table is 1 to 8 badges, then Elite Four defeated (58-63) |
| Grand Underground unlocks | Answered: cave pages group rows under "Added after ..." dividers (Strength, Defog, Icicle Badge, Waterfall, National Pokédex) |
| Distortion rows marked | Answered: yes, by `catch/div` dividers. 368 distortion rows, 229 outbreak rows |
| Pokéwalker slot chance and steps | Steps answered: all 162 slots on the 27 course pages. Chance **partial**: the page shows only a rarity word; a percentage sits in an HTML comment on 161 slots |
| Victory Point cost of recruiting and training | **Gap**: not on the Victory Point, Roster Ranch or Pokémon Champions pages, and two searches found only Battle Pass rewards |
| Champions gift rows | **Gap**: the Event Pokémon page never names Champions, and one search found no other page. Serebii's gift page, which ticket 012 names as the fill, was not read |

## Found on the way, for the build

- Item lists are not only ground items. A third of the distinct rows (10,962 of 29,909) begin "From", "Received", "Reward" and so on: NPC gifts, random finds and purchases. `ItemPickup` needs a rule. The split above is a guess from the first word of the description, and ticket 012 says the description itself does not ship.
- A trainer table often has no `game` parameter (361 pages have at least one such row), so the game must come from the section heading. Shop tables never name the game; headings word it many ways.
- `EventOutbreak` has one `game` per row, which doubles 9,445 merged records. A `games` list would halve the raw size.
