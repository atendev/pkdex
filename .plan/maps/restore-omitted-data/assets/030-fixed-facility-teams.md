# Fixed facility teams and Battle Pyramid items

Read on 2026-12-27. Sizes are gzip level 9 of compact rows from throwaway scripts, so they are not the final record shape.

## Answer in short

[Ticket 019](../tickets/019-trainer-records.md)'s sources already reach every team here except two: Leon's Battle Tower rosters and Sword and Shield's rental teams. They do not reach the Battle Pyramid's item tables. Bulbapedia has all three, about 3.3 KiB together.

"Reached" means the page holds a template that ticket 019 reads: a trainer location table (`trainerentry`) or a `{{Party}}` team block with `{{Pokémon}}` members. Ticket 018 read every main-space page that embeds one ([measurement](./018-measure-places-shops-trainers.md)). Its scripts were not committed, so this was checked from each page's templates, not by running its reader.

## Each one

| Item | Reached by 019 | Source and revision | What a row holds | Gzipped |
| --- | --- | --- | --- | --- |
| Trainer Hill (Emerald) | Yes, without moves | Bulbapedia `Trainer Hill` 4663548, 40 `trainerentry` rows: 32 international, 8 from the Japanese version. pret `pokeemerald` `d2e25d2` `src/data/battle_frontier/trainer_hill.h` | Bulbapedia: class, name, species, gender, held item, level "1-100". pret fields are listed under [pret's tower fields](#prets-tower-fields) | Bulbapedia 2.0 KiB; pret 3.5 KiB (102 used Pokémon), 5.8 KiB with the unused ones |
| Trainer Tower (FireRed, LeafGreen) | Yes, without moves | Bulbapedia `Trainer Tower` 4666742, 62 `trainerentry` rows: 52 international, 10 in the Japanese and trainer sections. pret `pokefirered` `ce6406d` `src/trainer_tower_sets.c` | Bulbapedia as above; pret under [pret's tower fields](#prets-tower-fields) | Bulbapedia 1.7 KiB; pret 2.7 KiB (72 distinct used sets), 8.4 KiB with all |
| World Tournament leaders, champions, mix teams and download tournaments | Yes | Bulbapedia: all 99 pages that a search for the location returns, 60 character pages (`Cheren` 4692322) and 39 tournament and other pages | 366 `{{Party}}` blocks, 2,074 `{{Pokémon}}` members, every one with moves. No block uses another row template. A leader uses some of the listed Pokémon, chosen by battle type | 15.0 KiB for 965 distinct sets; about 35 KiB as team lists |
| of which download tournaments | Yes | `Challenge the Champion Lance!` 4611582, `Gathered! Gym Leader!` 4647505, `World Championships Tournament` 4546893, `The Battle Between Legendary Pokémon` 4546904, `The Legendary Rotation Battle!` 4594285, `You Challenge the Unova League Too!` 4546891, `2012 Japan Representative Challenge` 4546888 | same; 156 members | 4.8 KiB ([ticket 025](./025-battle-facility-pools.md)) |
| Black Tower and White Treehollow bosses | Yes | `Black Tower` 4664871, `White Treehollow` 4683326: 11 teams, 33 members each | same, with Easy and Challenge levels | 2.1 KiB (ticket 025) |
| Leon's Battle Tower rosters | **No** | `Battle Tower (Galar)` 4664539: 98 `{{lop/facility}}` rows under five tier `{{Party}}` blocks | species, item, 4 moves, nature, EVs. The team is drawn at random from the tier's roster | 1.6 KiB |
| Sword and Shield rental teams | **No** | same page: 5 teams, 30 `{{Pokémon}}` blocks in `{{Pokémon/Grid}}`, outside any team block | species, gender, level, ability, item, moves. No trainer | 1.3 KiB |
| Galarian Star Tournament | Yes | `Galarian Star Tournament` 4400077: 27 teams, 81 members. Leon's team there is one of them | `{{Party}}` with moves | 2.7 KiB |
| Academy Ace Tournament | Yes | `Academy Ace Tournament` 4465666: 32 teams, 192 members | same | 4.2 KiB |
| Colosseum Battle Now | Yes | `Battle Now (Colosseum)` 4672106: 64 teams, 384 members | same. The player is lent one opponent's team | 8.6 KiB |
| XD Quick Battle | Yes | `Quick Battle` 4672392: 40 teams, 80 members | same | 3.0 KiB |
| Battle Pyramid items (Emerald) | **No** | Bulbapedia `Battle Pyramid` 4624361; check: pret `pokeemerald` `src/battle_pyramid.c` | two tables, below | 0.4 KiB |

Total about 43 KiB, or 49 KiB with pret's used tower sets. It adds the Bulbapedia sizes, with the World Tournament as distinct sets and its download row counted inside it. Most of it is already inside ticket 019's 620 KiB estimate, which counted every team block.

## Battle Pyramid items

Bulbapedia has two tables: ten items for each of 40 rounds, and the percent chance of each of the ten on floors 1 to 7 and through the Pickup ability. They are wikitext tables with `{{Bag3}}` cells, not an item list template, so no ticket 012 or 019 reader picks them up.

Compared with `src/battle_pyramid.c` at `d2e25d2`:

- Rounds 1 to 20 match pret's `sPickupItemsLvl50`, all 200 cells. `sPickupItemsLvlOpen` is identical to it.
- Rounds 21 to 40 repeat rounds 1 to 20. That is right for items on the floor, which the code picks by round modulo 20.
- Pickup differs: the code stops at round 20 and keeps its items, without wrapping. The record should say so.
- The chances match too: floors 1 to 7 against `sPickupItemSlots`, and the Pickup row against `sPickupPercentages`.

The shape is `{ rounds: item[20][10], floorChances: percent[7][10], pickupChances: percent[10] }`, plus a note that rounds wrap after 20 for floor items (`floorRoundsWrap`) and stop at 20 for Pickup.

## Licences

| Source | Licence | Standing |
| --- | --- | --- |
| Bulbapedia | CC BY-NC-SA 2.5 | in use for numbers and names, never its prose |
| pret | no licence file | approved ([ticket 016](../tickets/016-approved-no-licence-sources.md)). [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md)'s trainer table update allows items, IVs, held items, levels and moves from both tower files. It does not name EVs, ability numbers or personality values, which those files also hold, or `battle_pyramid.c`. The build must add them to ADR 0005 before reading them |
| Pokemon-XD-Code | GPL-2.0 | no trainer data (ticket 019), so nothing for Battle Now or Quick Battle |

Names and classes come from Bulbapedia only, as ADR 0005 requires.

## pret's tower fields

`trainer_hill.h` and `trainer_tower_sets.c` hold the same fields for each Pokémon: species, held item, four moves, the six IVs, the six EVs, ability number, personality value (which gives the nature), friendship and trainer ID. Trainer Tower also has a level, which the game replaces with the player's. Names, nicknames and speech are in the files and are not taken.

## For the build

- Both pret files store six Pokémon per trainer and the game uses only some. Trainer Hill uses three: the first trainer of a floor the first three, the second the last three (`sTrainerPartySlots` in `src/trainer_hill.c`). Trainer Tower picks by floor from `sSingleBattleChallengeMonIdxs` (two), `sDoubleBattleChallengeMonIdxs` and `sKnockoutChallengeMonIdxs` (one each) in `src/trainer_tower.c`. A build reading pret must take only those.
- Both towers set levels from the player's party, so ticket 019's "`level` is missing for a facility team that scales" applies.
- Matching each Bulbapedia row to a pret row was not tried.

## Open for a shape decision

- Rental teams have no opponent, so they are not trainer battles. [Ticket 029](../tickets/029-battle-facility-pool-shape.md) has `rental: true` pools.
- Leon's rosters and the World Tournament leader lists are drawn at random. Ticket 029 sends random draws to the pool files; ticket 019 has `picks` on a trainer's team.
- The Pyramid item tables have no home in either shape.
- Whether the Japanese-version tower rows ship. The Bulbapedia tower sizes above include them.
