# Battle facility pools: sources and size

Read on 2026-12-27. Sizes are compact JSON with slugs, gzipped at level 9, measured by throwaway scripts. They are not the final record shape. "Sets" are species, item, moves and, where stated, nature, EVs, ability, level or stats. "Trainers" are who draws from which sets. Speech and dialogue were not taken.

## Licences

| Source | Licence | Standing |
| --- | --- | --- |
| pret | no licence file for the data | approved ([ticket 016](../tickets/016-approved-no-licence-sources.md)). The ADR 0005 update names "trainer tables", so it should name facility tables too |
| Bulbapedia | CC BY-NC-SA 2.5 | already in use for numbers and names, never its prose |

## Fields each source gives

| Source rows | Fields of a set |
| --- | --- |
| pret Crystal | species, item, moves, level, DVs, stat experience |
| pret Ruby, Sapphire and Emerald sets | species, item, moves, EV spread, nature |
| pret Emerald wild Pokémon | species, level, moves |
| pret Generation IV sets, Battle Hall included (16 bytes) | species, 4 moves, EV flags, nature, item, form |
| Bulbapedia facility lists (Battle Hall, Subway, Maison, Tree, Royal, Agency, Sword and Shield Tower and Restricted Sparring) | species, item, moves, nature, EVs |
| Bulbapedia BDSP Battle Tower | species, ability, item, moves, stats |
| Bulbapedia Pokémon blocks (Stadium, Dynamax Adventure, fixed teams) | species, moves, and where stated level, gender, ability, item, nature |
| Bulbapedia Eternal Battle Reverie | species, level, moves, nature, effort levels |

## Source order

[Ticket 019](../tickets/019-trainer-records.md) and [ticket 016](../tickets/016-approved-no-licence-sources.md) set the order: Bulbapedia first, pret fills holes, and pret's number wins a conflict. ADR 0005 also bars names from pret, so trainer names and classes come from Bulbapedia. The pret sizes below include pret's labels where it has them (Crystal, Ruby, Emerald, Platinum), as stand-ins of the same size.

Bulbapedia has these pages for Generations 2 to 4: Battle Tower Pokémon in Generation II (4597934, 210 sets) and in Ruby and Sapphire (4597938); Battle Frontier Pokémon in Generation III (4601386) and in Generation IV, Groups 1 and 2 (4552498, 4552579, 950 sets); Battle Frontier Trainers in Generation III (4605618) and IV (4163944). No Bulbapedia page was looked for on the Battle Tents, Pyramid, Pike or apprentices. The two sources' values were not compared.

## Pools pret has (Generations 2 to 4)

| Facility and games | Repository at commit, path | Shape | Gzipped |
| --- | --- | --- | --- |
| Battle Tower, Crystal | pokecrystal `cd787f9`, `data/battle_tower/{parties,classes}.asm` | 210 sets (item, moves, level, DVs, stat experience) in 10 level groups; 70 trainers | 5.7 KiB |
| Battle Tower, Ruby and Sapphire | pokeruby `5784633`, `src/data/battle_tower/` | 300 level 50 and 300 level 100 sets (item, moves, EV spread, nature); 100 trainers, matched by team flags | 14.0 KiB |
| Battle Frontier, Emerald | pokeemerald `d2e25d2`, `src/data/battle_frontier/battle_frontier_{mons,trainers,trainer_mons}.h` | 882 sets; 300 trainers with 13,730 references | 28.9 KiB |
| Battle Tents, Emerald | same, `battle_tent.h` | 160 sets; 90 trainers | 6.1 KiB |
| Battle Pyramid wild Pokémon, Emerald | same, `battle_pyramid_*_wild_mons.h` | 320 entries (species, level, moves) | 3.2 KiB |
| Battle Pike wild Pokémon, Emerald | same, `src/battle_pike.c` | 24 entries | 0.3 KiB |
| Apprentices, Emerald | same, `apprentice.h` | 16 apprentices, species and moves | 2.4 KiB |
| Battle Tower, Diamond and Pearl | pokediamond `b623abe`, `files/battle/b_tower/{btdpm,btdtr}` (binary) | 951 sets; 307 trainers, 14,918 references | 34.7 KiB |
| Battle Frontier, Platinum | pokeplatinum `458f659`, `res/trainers/frontier/` | 951 sets (entry 0 is empty); 315 trainers, 16,664 references | 41.5 KiB |
| Battle Frontier, HeartGold and SoulSilver | pokeheartgold `8b64f1e`, `files/a/2/0/{2,3}` (binary) | the same 950 sets as Platinum; 315 trainers, 93 with a pool Platinum lacks | 4.6 KiB for those 93 |
| Battle Hall, Platinum, HeartGold and SoulSilver | pokeplatinum `458f659`, `res/prebuilt/battle/b_pl_stage/pl_bsdpm.narc` (pokeheartgold `8b64f1e`, `files/a/2/0/4`, byte for byte the same); species list in `src/overlay104/battle_hall_helpers.c` | 477 sets (478 entries); trainers are the Frontier's | 5.1 KiB as numbers; counted once, under Bulbapedia |

- Diamond and Pearl sets are not Platinum's: only 15 records are identical.
- HeartGold also holds a copy of the Diamond and Pearl tables at `files/a/1/2/{8,9}`, byte for byte.
- FireRed (`ce6406d`, `src/data/battle_tower/`) holds sets identical to Ruby's and no trainer table. I did not check whether the game can reach them.
- Binary layouts: a set is 16 bytes (species, 4 moves, EV flags, nature, item, form). A trainer is class, count, set numbers. Species, item and nature numbers matched Platinum's readable files with no mismatch.

pret total, without the FireRed copy: about 140 KiB.

## Pools Bulbapedia has (Stadium and Generations 5 to 8)

Pages are "List of …", read through the MediaWiki API. Revision ids follow the page names.

| Facility and games | Pages (revision) | Shape | Gzipped |
| --- | --- | --- | --- |
| Battle Subway, BW and B2W2 | Battle Subway Pokémon (4630298), Trainers and 42 subpages (4610272) | 988 sets; 112 trainer groups | 25.0 KiB |
| Battle Maison, XY and ORAS | Battle Maison Pokémon and /Super (4281978), Trainers and 69 subpages (4144646) | 1,072 sets; 145 groups | 28.5 KiB |
| Battle Tree, SM and USUM | Battle Tree Pokémon (4555674), Trainers and 35 subpages (4382952) | 1,013 sets; 128 groups | 28.9 KiB |
| Battle Royal Dome, SM and USUM | Battle Royal Dome Pokémon (4555673), Trainers and 25 subpages (4090447) | 498 sets; 41 groups | 13.6 KiB |
| Battle Agency bosses, USUM | Battle Agency (4666181) | 24 sets; rentals and opponents are the Battle Tree's | 0.9 KiB |
| Battle Tower, Sword and Shield | Battle Tower Pokémon in Sword and Shield (4281323), Trainers (4090446) and 25 subpages | 809 sets; 86 trainer entries with 8,982 references, naming the same 809 sets | 15.0 KiB for sets, 8.2 KiB for trainer pools |
| Restricted Sparring, Sword and Shield | Restricted Sparring Pokémon (4563062) | 150 sets | 4.5 KiB |
| Dynamax Adventure, Sword and Shield | Dynamax Adventure (4693293) | 273 rental and wild sets | 6.4 KiB |
| Battle Tower, BDSP | Battle Tower Trainers in BDSP and 54 subpages (4090449) | 997 sets with stats; 578 trainer teams | 43.4 KiB |
| Battle Hall, Generation IV | Battle Hall Pokémon (4563059) | 477 sets | 9.0 KiB |
| Stadium (Poké, Pika, Prime, Petit Cups, Gym Leader Castle) | Rental Pokémon pages (4681506, 4398326, 4397991, 4398329, 4398338) | 808 sets | 8.4 KiB |
| Stadium 2 | Rental Pokémon (4690820), Little Cup (4398339) | 354 sets | 5.0 KiB |
| Eternal Battle Reverie, Legends: Arceus | List of Eternal Battle Reverie Pokémon (4338446) | 250 entries, 248 distinct, in battles 1 to 10, 11 to 20 and 21 on, single and multi | 3.9 KiB |
| Japanese Stadium | L1-30 and L50-55 (4398330, 4398331) | 73 sets; not an English game | 1.3 KiB |
| Battle Revolution rental passes | Rental Pass (4658175) | 6 passes, 36 sets | 1.4 KiB |

Bulbapedia total, without the Japanese game: about 202 KiB. The Stadium, Stadium 2 and Battle Revolution rows (about 15 KiB) are not pkdex games, and [ticket 019](../tickets/019-trainer-records.md) does not ship their teams.

## Facilities with no pool of their own

- Emerald's Battle Frontier facilities draw from the pret Emerald tables above.
- Platinum's Battle Arcade and Battle Castle load the Frontier trainer and Pokémon tables (`battle_arcade.c` and `battle_castle.c` in `src/overlay104/`, archives `PL_BTDTR` and `PL_BTDPM`). The Battle Factory's page (4681289) points to the Frontier set lists. Only the Battle Hall has its own set archive.
- The Battle Institute (4667000) uses the Battle Subway and Battle Maison trainers.
- The World Tournament's Rental Master Tournament (4647623) uses the Super Battle Subway opponents' sets.

## Not pools

These are fixed teams, so they fit the trainer record of [ticket 019](../tickets/019-trainer-records.md). Whether its source list already reaches them was not checked. Sizes are of the distinct sets.

| Teams | Source | Distinct sets | Gzipped |
| --- | --- | --- | --- |
| Emerald Trainer Hill, FireRed Trainer Tower | pret `trainer_hill.h`, `trainer_tower_sets.c` | not measured | not measured |
| World Tournament leader, champion and mix teams | Bulbapedia; a leader picks from their own list | 708 | 12.8 KiB |
| World Tournament download tournaments | 7 pages linked from the World Tournament page (4664864), such as Challenge the Champion Lance! (4611582) | 155 | 4.8 KiB |
| Black Tower and White Treehollow bosses | Bulbapedia | not counted | 2.1 KiB |
| Sword and Shield rental teams and Leon's rosters | Battle Tower (Galar) (4664539) | 30 rental and 98 roster entries | 3.4 KiB |
| Colosseum Battle Now | Battle Now (Colosseum) (4672106), 64 teams | 384 | 9.2 KiB |
| XD Quick Battle | Quick Battle (4672392), 40 teams | 80 | 3.3 KiB |
| Battle Revolution Rank 1 colosseum opponents | 10 colosseum pages, such as Gateway Colosseum (4664720) | 483 | 12.0 KiB |

Sword and Shield's Galarian Star Tournament (4400077) and Scarlet and Violet's Academy Ace Tournament (4465666) pick opponents at random from named characters with fixed teams. Their sizes were not measured.

## Cannot be had, or not checked

- Battle Revolution opponents above Rank 1 of Single Battles: the colosseum page says "The Pokémon and Trainers are not set, except during Rank 1 of Single Battles", and no list was found.
- Lagoon Colosseum (4677470) lists no teams. It is multiplayer only.
- Black Tower and White Treehollow ordinary Trainers: each takes two Pokémon at random from a personal pool, but neither page (4664871, 4683326) lists those pools; both are marked as needing them. pret has no Generation V code. Only the boss teams above are listed.
- Let's Go: no facility with a random pool was found, by page title and full-text search. Z-A pools are in ticket 019.
- Not checked: the code that says which trainer or set appears at which streak, and the Castle's rules. Neither is a Pokémon pool.

## Total

About 345 KiB gzipped for every pool above (141 from pret, 202 from Bulbapedia), or about 330 KiB without Stadium and Battle Revolution. The fixed teams under "Not pools" are not in it. Nothing here was compared between the two sources except the counts for Crystal.

Bulbapedia note: the first measurement reads waited 0.6 seconds between requests, not the 5 seconds its robots.txt asks. The later reads (Sword and Shield trainers and the fixed teams) waited 5 seconds. The build must keep the 5 seconds.
