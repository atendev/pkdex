# Battle facility pools: sources and size

Read on 2026-12-27. Sizes are compact JSON with slugs, gzipped at level 9, measured by throwaway scripts. They are not the final record shape. "Sets" are species, item, moves and, where stated, nature, EVs, ability, level or stats. "Trainers" are who draws from which sets. Speech and dialogue were not taken.

## Licences

| Source | Licence | Standing |
| --- | --- | --- |
| pret | no licence file for the data | approved ([ticket 016](../tickets/016-approved-no-licence-sources.md)). The ADR 0005 update names "trainer tables", so it should name facility tables too |
| Bulbapedia | CC BY-NC-SA 2.5 | already in use for numbers and names, never its prose |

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
| Battle Tower, Sword and Shield | Battle Tower Pokémon in Sword and Shield (4281323) | 809 sets; no trainer pools read | 15.0 KiB |
| Restricted Sparring, Sword and Shield | Restricted Sparring Pokémon (4563062) | 150 sets | 4.5 KiB |
| Dynamax Adventure, Sword and Shield | Dynamax Adventure (4693293) | 273 rental and wild sets | 6.4 KiB |
| Battle Tower, BDSP | Battle Tower Trainers in BDSP and 54 subpages (4090449) | 997 sets with stats; 578 trainer teams | 43.4 KiB |
| Battle Hall, Generation IV | Battle Hall Pokémon (4563059) | 477 sets | 9.0 KiB |
| Stadium (Poké, Pika, Prime, Petit Cups, Gym Leader Castle) | Rental Pokémon pages (4681506, 4398326, 4397991, 4398329, 4398338) | 808 sets | 8.4 KiB |
| Stadium 2 | Rental Pokémon (4690820), Little Cup (4398339) | 354 sets | 5.0 KiB |
| Japanese Stadium | L1-30 and L50-55 (4398330, 4398331) | 73 sets; not an English game | 1.3 KiB |
| Battle Revolution rental passes | Rental Pass (4658175) | 6 passes, 36 sets | 1.4 KiB |

Bulbapedia total, without the Japanese game: about 196 KiB.

- The Pokémon World Tournament's Rental Tournament rents the Battle Subway's Normal sets (Rental Tournament, 4647622), so it needs no pool of its own.
- A Gen II Bulbapedia page (4597934) repeats Crystal's 210 sets and can serve as a check.

## Not pools

These are fixed teams, so they fit the trainer record of [ticket 019](../tickets/019-trainer-records.md). Whether its source list already reaches them was not checked.

- Emerald Trainer Hill (`trainer_hill.h`) and FireRed Trainer Tower (`trainer_tower_sets.c`).
- World Tournament leader, champion and mix teams: 708 distinct sets, 12.8 KiB, where a leader picks from their own list.
- Black Tower and White Treehollow bosses: 2.1 KiB.

## Cannot be had, or not checked

- World Tournament download tournaments: event downloads. The Pokémon World Tournament page (4664864) was not searched further, and no list page was found.
- Scarlet and Violet, Let's Go, Legends: Arceus: I found no facility with a random pool, but searched only page titles. Z-A pools are in ticket 019.
- Sword and Shield Battle Tower: the Battle Tower (Galar) page (4664539) also has five rental teams and Leon's rosters. Neither was measured.
- Not checked: Battle Revolution's colosseum opponents, Colosseum and XD random modes, Diamond and Pearl or HeartGold sources for the Battle Hall and Castle rules, and the code that says which trainer or set appears at which streak.

## Total

About 340 KiB gzipped for every pool above (140 from pret, 196 from Bulbapedia). Nothing here was compared between the two sources except the counts for Crystal.

Bulbapedia note: these measurement reads waited 0.6 seconds between requests, not the 5 seconds its robots.txt asks. The build must keep the 5 seconds.
