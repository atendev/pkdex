# Restore omitted data

## Destination

A settled list of what pkdex adds: every piece of data it left out, each with its source, licence, shape and size, or a cited reason it cannot be had. Building it is a second map.

## Notes

- The owner asked on 2026-12-27 for everything that was left out. Auto mode made many of those decisions, so an old ticket is evidence, not a limit.
- Scope: everything, including gaps no source covers today. "Already ships, or can be worked out from what ships" is not a gap.
- Sources with no licence, or that forbid copying, stay out. This covers Fortelle. Serebii, Almar's and pret are the exception: they stay and may supply new numbers (never text) from any page, after licensed sources and Bulbapedia; pret's number ships where it contradicts them. See [ticket 016](./tickets/016-approved-no-licence-sources.md). The research for tickets 006 and 007 left these three out.
- Official game text and phrases are Nintendo's and The Pokémon Company's, so they may be read from Bulbapedia. Bulbapedia's own writing stays out.
- A gap no allowed source fills stays empty and is listed in `docs/limitations.md` with what was checked. No estimates.
- Simulator data ships as plain values only, never code.
- English only.
- Start from [assets/inventory.md](./assets/inventory.md). It is a subagent's sweep, so check a line before relying on it.
- Skills: `grilling` and `domain-modeling` for grilling tickets. Terms go in `CONTEXT.md`. "Adding a field" in `CONTRIBUTING.md` says what a new field costs.

## Decisions so far

- [Where the descriptions come from](./tickets/001-descriptions-sources.md): PokeAPI has text for most entries; one text per entity adds about 82 kB compressed.
- [Species, forme, item and nature facts we drop](./tickets/002-species-item-facts.md): New: habitat, contest and berry data, fling power, Conquest and some flags; several other items repeat what ships.
- [Older-game and transfer moves](./tickets/003-learnset-sources.md): Transfer adds the most moves; PKHeX, already approved, gives Z-A Alpha and Pokewalker moves.
- [Simulator and competitive values](./tickets/004-simulator-values.md): Tiers, formats, ratings, CAP and Custom entries and some flags are plain data; legality checks and power formulas are code.
- [What the unread game files hold](./tickets/005-unread-game-files.md): Grand Underground slots have no rates; static, gift and trade tables are C# source.
- [Sources for missing places, encounters and prices](./tickets/006-place-item-gap-sources.md): Bulbapedia has Paldea and Hisui level ranges and DLC prices; no rates found for Arceus or Grand Underground.
- [Sources for missing stats and battle values](./tickets/007-creature-battle-gap-sources.md): PKHeX and newer Showdown fill some battle values; no source for Champions catch rate, friendship or evolution.
- [How descriptions ship](./tickets/008-description-records.md): Moves, abilities and items get `flavorText`, each different text once with its version groups; PokeAPI first, Bulbapedia fills gaps; DLC views use the base game's text; Master Ball text returns (ADR 0008).
- [Which species and item facts get fields](./tickets/009-species-item-fields.md): Everything new ships: Conquest in its own folder, contest data on moves plus one lookup file, ride builds and meteors as appearances, PokeAPI fling power only where `@pkmn` has none.
- [Whether the approved no-licence sources stay](./tickets/016-approved-no-licence-sources.md): Serebii, Almar's and pret stay and may supply new numbers, after licensed sources and Bulbapedia; pret's number ships where it contradicts them.
- [Which simulator values get fields](./tickets/010-simulator-fields.md): Tiers, formats and ability ratings ship as dated files read from Showdown weekly; CAP, Pokéstar props and MissingNo. get their own lookups outside ordinary lists; plain values become ordinary fields (ADR 0009).
- [How extra learnset sources ship](./tickets/011-learnset-shape.md): Dream World, Pokéwalker and Z-A alpha moves become learn methods; transfer marks stay out; pkdex promises each record has a source, not that a move is legal.
- [Places, encounters and prices to add](./tickets/012-places-encounters-prices.md): Everything with an allowed source ships, including one-time Pokémon, raids, shops and pickups; PKHeX's C# tables may be read; trainers get their own ticket.
- [Battle values and rules to add](./tickets/013-battle-values-rules.md): Every sourced battle value ships; status, stat and battle rules become plain data with no calculator; the 88 Z-A base experience values are wrong and come from `personal_za`; abilities in Let's Go, Arceus and Z-A get a new `stored` state (in the data, no effect in play).
- [Later contest values and berry values by game](./tickets/017-later-contest-berry-values.md): Bulbapedia covers ORAS and BDSP contest values and berry values by game, with some holes; no text for Conquest-only abilities. The shipped berry values are Gen 4 and BDSP only, and Kee and Maranga growth times use the wrong unit.
- [Measure places, raids, shops, pickups and trainers](./tickets/018-measure-places-shops-trainers.md): about 560 KiB compressed without trainers (660 KiB with gift rows), trainers up to 790 KiB more; a few small kinds and the Victory Point recruit cost stay gaps.
- [Items the positive-number filter drops](./tickets/021-dropped-items-filter.md): the number test drops one official item, Berserk Gene (number 0), which gets added; the CAP items Crucibellite and Vile Vial stay in `dex.cap.items`.
- [Random-battle sets: what is plain and how big](./tickets/020-random-battle-sets.md): The JSON files are plain data and ship (28 files, about 530 KiB compressed, including Draft Factory matchups and CAP sets); invented modes and generator code stay out.
- [Trainer records](./tickets/019-trainer-records.md): one record per trainer battle, one file per version group; starter, difficulty and rematch teams sit inside it; Bulbapedia first, pret fills Generations 1 to 4, za-textport gives Z-A; about 620 KiB compressed before pret's unmeasured additions.
- [Constants of the damage, catch and experience formulas](./tickets/023-formula-constants.md): Bulbapedia has the main-game constants, pret follows for Generations 1 to 4; gaps include the Let's Go, Arceus and Z-A experience formulas, Champions, and most Arceus friendship amounts; nothing was compared with pret yet.
- [How random-battle sets ship](./tickets/024-random-battle-shape.md): 28 dated files in `random-battles/{ruleset}/{kind}.json` under `data/competitive/` and `data/cap/`, in three shapes; matchups ship unpacked; one crosswalk entry; about 580 KiB compressed.
- [How later contest values and per-game berry values ship](./tickets/022-later-contest-berry-shape.md): each contest system gets its own block on a move; berry growth and taste are rows that name their games, with growth in total hours, which fixes Kee and Maranga; 33 Hyper berries become items; holes are markers.
- [Cooking data and missing Mega Dimension items](./tickets/026-cooking-data.md): Bulbapedia covers every cooking kind, about 30 kB compressed; pkdex lacks 32 Z-A and Mega Dimension items, about 3 kB, from za-textport numbers and Bulbapedia names and text.
- [Battle facility pools: sources and size](./tickets/025-battle-facility-pools.md): pret covers Generations 2 to 4 and Bulbapedia covers Stadium, 5 to 8 and Legends: Arceus, about 345 KiB compressed; Battle Revolution above Rank 1 and ordinary Black Tower and White Treehollow trainers cannot be had.
- [Aprijuice and Poke Beans food data](./tickets/028-aprijuice-pokebean-data.md): Bulbapedia covers Aprijuice and Poké Beans, about 1.4 kB compressed; the Aprijuice stand price, its default drinks' flavors and parts of some taste phrases are gaps.
- [How battle facility pools ship](./tickets/029-battle-facility-pool-shape.md): 15 files, one per pool, each holding its sets once and saying which trainers or stages draw from them and when; Bulbapedia first, pret checks and fills two Battle Tents; ADR 0005 names pret's facility tables; about 325 KiB compressed (estimate).
- [How cooking data and the missing Z-A items ship](./tickets/027-cooking-data-shape.md): cooking data ships as one file per food in `data/cooking/`; the third donut star is 350; PKHeX's donut Berry table is a build check; the 32 missing Z-A names become 43 items, with each plush level its own item; pret corrects the Gold Pokéblock rule and Platinum's Poffin smoothness floor, and supplies the Aprijuice stand's drinks and price.
- [Fixed facility teams and Battle Pyramid items](./tickets/030-fixed-facility-teams.md): ticket 019's sources reach all the fixed teams except Leon's Tower rosters and Sword and Shield's rentals (towers lack moves, which pret adds) and miss the Pyramid item tables; Bulbapedia has all three, about 3.3 KiB; ADR 0005 must add more pret tower fields before the build reads them.
- [Poké Pelago and Refresh data](./tickets/031-pelago-refresh-data.md): Bulbapedia has it, about 4 kB compressed (10 kB with Mohn's lines); most Isle Abeens visitors are missing from what ships; petting spots and care-tool move lists cannot be had.
- [Pokémon-Amie data beyond Poké Puffs](./tickets/033-amie-data.md): Bulbapedia has it, about 4 kB compressed (206 Décor items, stat points, minigames, visitor gift rules); petting spots, Making Faces requests and exact gift odds cannot be had.
- [Restaurant, café and stall food](./tickets/035-meals-stalls-data.md): Bulbapedia covers meals, café menus, juices, malasadas and Z-A courses, about 10 kB compressed; sandwich piece limits and the Z-A café friendship amount are gaps.
- [How Poké Pelago and Pokémon Refresh data ship](./tickets/032-pelago-refresh-shape.md): Isle Abeens visitors become 300 encounter rows with exact rates; affection levels and battle benefits join `battle-rules.json`; island, Refresh, petting and message data ship as four files in `data/side-features/`; Mohn's lines stay out; about 5 kB compressed.
- [Package size and loading](./tickets/014-package-size.md): one package and one `createDex()`; new data loads only through its own lookups when asked for; about 110 MB unpacked and an 11 MB download (estimates), so the build limit rises from 100 to 130 MB and the release check fails over a 15 MB download; Legends: Z-A trainers and Draft Factory matchups pass the 1 MB file limit, so all trainer files and the matchups split into an index and numbered parts.
- [How Pokémon-Amie data ships](./tickets/036-amie-shape.md): one file, `data/side-features/pokemon-amie.json`, holds 206 Décor items (not bag items), stat events, minigames, visitors and cues; Poké Puff numbers stay in `poke-puffs.json`, which gains puff IDs; visitor stay chances stay out; about 5 kB compressed (estimate).
- [How rental teams, random rosters, Pyramid items and Japanese tower rows ship](./tickets/034-fixed-teams-shape.md): Leon's rosters, the rental teams and Pyramid items join two pool files; World Tournament lists and all 14 Japanese tower rows are trainer battles, marked by `edition`; ADR 0005 names pret's tower fields; about 3 KiB compressed (estimate).
- [Battle Café, Battle Buffet and Food Court rewards](./tickets/038-cafe-buffet-rewards.md): Bulbapedia has all three, about 0.9 kB compressed; every reward item already has an ID; Café drop odds and the Food Court Berry and Buffet dish odds are gaps.
- [How restaurant, café and stall food ships](./tickets/037-meals-stalls-shape.md): five files in `data/eateries/` hold Paldea meals, Z-A café menus, Lumiose restaurants (X and Y rules too), the Juice Shoppe and Alola food; none of it is an item or shop record; four missing dish levels are looked up on Serebii, else marked; about 11 kB compressed (estimate).
- [How Battle Café, Battle Buffet and Food Court rewards ship](./tickets/039-cafe-buffet-rewards-shape.md): three more files in `data/eateries/`, one per place; unknown odds are markers beside each random choice; the Buffet's line rules and game text ship; trainers stay in ticket 019's records under three new `facility` values; about 1.5 kB compressed (estimate).
- [Create the build map](./tickets/015-build-map.md): 32 build tickets in [the build map](../restore-omitted-data-build/map.md), approved with the lookup names; one release after all of them, and one `NOTICE` and one limitations page.

## Not yet specified

## Out of scope

- Non-English names and text. The owner chose English only.
- A separate sprite package, and sprite files inside `pkdex`. Records keep their picture links.
- Simulator code and handler functions.
- Data that repeats what already ships, such as item `num`.
- Guessed or inherited values.
