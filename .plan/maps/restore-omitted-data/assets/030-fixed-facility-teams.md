# Fixed facility teams and Battle Pyramid items

Read on 2026-12-27. Sizes are gzip level 9 of compact rows from throwaway scripts, so they are not the final record shape.

## Answer in short

[Ticket 019](../tickets/019-trainer-records.md)'s sources already reach every team here except two: Leon's Battle Tower rosters and Sword and Shield's rental teams. They do not reach the Battle Pyramid's item tables. Bulbapedia has all three, about 3.8 KiB together.

"Reached" means the page holds a template that ticket 019 reads: a trainer location table (`trainerentry`) or a `{{Party}}` team block with `{{Pokémon}}` members. Ticket 018 read every main-space page that embeds one ([measurement](./018-measure-places-shops-trainers.md)). Its scripts were not committed, so this was checked from each page's templates, not by running its reader.

## Each one

| Item | Reached by 019 | Source and revision | What a row holds | Gzipped |
| --- | --- | --- | --- | --- |
| Trainer Hill (Emerald) | Yes, without moves | Bulbapedia `Trainer Hill` 4663548, 40 `trainerentry` rows (32 international, 8 Japanese). pret `pokeemerald` `d2e25d2` `src/data/battle_frontier/trainer_hill.h` | Bulbapedia: class, name, species, gender, held item, level "1-100". pret adds moves and the rest of the set | Bulbapedia 2.0 KiB; pret 4.6 KiB |
| Trainer Tower (FireRed, LeafGreen) | Yes, without moves | Bulbapedia `Trainer Tower` 4666742, 62 `trainerentry` rows. pret `pokefirered` `ce6406d` `src/trainer_tower_sets.c` | as above | Bulbapedia 1.7 KiB; pret 7.3 KiB |
| World Tournament leaders, champions, mix teams | Yes | Bulbapedia character and tournament pages (`Cheren` 4692322; a text search finds 99 pages that name the location) | `{{Party}}` with moves, ability, level. A leader uses some of the listed Pokémon, chosen by battle type | 12.8 KiB, 708 sets ([ticket 025](./025-battle-facility-pools.md)) |
| World Tournament download tournaments | Yes | 7 pages: 4611582, 4647505, 4546893, 4546904, 4594285, 4546891, 4546888 | same; 156 members | 4.8 KiB (ticket 025) |
| Black Tower and White Treehollow bosses | Yes | `Black Tower` 4664871, `White Treehollow` 4683326: 11 teams, 33 members each | same, with Easy and Challenge levels | 2.1 KiB (ticket 025) |
| Leon's Battle Tower rosters | **No** | `Battle Tower (Galar)` 4664539: 98 `{{lop/facility}}` rows under five tier `{{Party}}` blocks | species, item, 4 moves, nature, EVs. The team is drawn at random from the tier's roster | 3.4 KiB with the rentals (ticket 025) |
| Sword and Shield rental teams | **No** | same page: 5 teams, 30 `{{Pokémon}}` blocks in `{{Pokémon/Grid}}`, outside any team block | species, gender, level, ability, item, moves. No trainer | in the row above |
| Galarian Star Tournament | Yes | `Galarian Star Tournament` 4400077: 27 teams, 81 members. Leon's team there is one of them | `{{Party}}` with moves | 2.7 KiB |
| Academy Ace Tournament | Yes | `Academy Ace Tournament` 4465666: 32 teams, 192 members | same | 4.2 KiB |
| Colosseum Battle Now | Yes | `Battle Now (Colosseum)` 4672106: 64 teams, 384 members | same. The player is lent one opponent's team | 8.6 KiB |
| XD Quick Battle | Yes | `Quick Battle` 4672392: 40 teams, 80 members | same | 3.0 KiB |
| Battle Pyramid items (Emerald) | **No** | Bulbapedia `Battle Pyramid` 4624361; check: pret `pokeemerald` `src/battle_pyramid.c` | two tables, below | 0.4 KiB |

Total about 55 KiB. Most of it is already inside ticket 019's 620 KiB estimate, which counted every team block.

## Battle Pyramid items

Bulbapedia has two tables: ten items for each of 40 rounds, and the percent chance of each of the ten on floors 1 to 7 and through the Pickup ability. They are wikitext tables with `{{Bag3}}` cells, not an item list template, so no ticket 012 or 019 reader picks them up.

Compared with `src/battle_pyramid.c` at `d2e25d2`:

- Rounds 1 to 20 match pret's `sPickupItemsLvl50`, all 200 cells. `sPickupItemsLvlOpen` is identical to it.
- Rounds 21 to 40 repeat rounds 1 to 20. That is right for items on the floor, which the code picks by round modulo 20.
- Pickup differs: the code stops at round 20 and keeps its items, without wrapping. The record should say so.
- Spot check of the chances: floor 1 and the Pickup row match `sPickupItemSlots` and `sPickupPercentages`. Floors 2 to 7 were not compared.

The shape is `{ rounds: item[20][10], floorChances: percent[7][10], pickupChances: percent[10] }`.

## Licences

| Source | Licence | Standing |
| --- | --- | --- |
| Bulbapedia | CC BY-NC-SA 2.5 | in use for numbers and names, never its prose |
| pret | no licence file | approved ([ticket 016](../tickets/016-approved-no-licence-sources.md)). [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md)'s trainer table update covers Trainer Hill and, as a FireRed trainer table, `trainer_tower_sets.c`. It does not name `battle_pyramid.c` |
| Pokemon-XD-Code | GPL-2.0 | no trainer data (ticket 019), so nothing for Battle Now or Quick Battle |

Names and classes come from Bulbapedia only, as ADR 0005 requires.

## For the build

- pret stores six Pokémon per Trainer Hill trainer, and the game uses three of them (`sTrainerPartySlots` in `src/trainer_hill.c`). A build reading pret must take only those three. Trainer Tower's file was not checked for the same thing.
- Both towers set levels from the player's party, so ticket 019's "`level` is missing for a facility team that scales" applies.
- Matching each Bulbapedia row to a pret row was not tried.

## Open for a shape decision

- Rental teams have no opponent, so they are not trainer battles. [Ticket 029](../tickets/029-battle-facility-pool-shape.md) has `rental: true` pools.
- Leon's rosters and the World Tournament leader lists are drawn at random. Ticket 029 sends random draws to the pool files; ticket 019 has `picks` on a trainer's team.
- The Pyramid item tables have no home in either shape.
