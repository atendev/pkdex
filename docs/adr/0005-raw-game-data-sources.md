# Raw game data is a value source, as numbers and ids only

pkdex reads the numbers that games and their extractions hold, not only the numbers other databases copied from them. This replaces the rule of [ticket 004](../../.plan/maps/all-generations/tickets/004-source-authority-and-conflicts.md) that pret and PKHeX are "checks only". That rule applied before [ADR 0004](./0004-game-datamine-as-a-source.md) took one datamine in. The user decided on 2026-12-09 that the same approach holds for the sources below.

## Allowed

- PKHeX, `PKHeX.Core/Resources/byte/personal`: the per-game personal tables, integrated first. Its encounter tables (`wild`) follow.
- PekanMmd/Pokemon-XD-Code: Colosseum and XD tables.
- pret disassemblies: pokered, pokecrystal, pokegold, pokeemerald and pokefirered.
- projectpokemon/za-textport, already in by ADR 0004.

Each source gets its own pin, extract, forme or id map, fixture and manifest entry, as za-textport has. A source is used for the games its files describe, and never for a game it only copies from another.

## What is taken

Numbers and ids: base stats, type codes, ability numbers, effort yields, egg groups, gender ratios, growth rates, hatch cycles, friendship, base experience, catch rate, height, weight, and for later sources encounter slots, levels and rates. The extract in the cache and the fixtures holds numbers only. Names are join keys through committed tables (`tables/pkhex-formes.json`, `tables/pkhex-abilities.json`), which hold pkdex ids and the source's row numbers.

The binary layout of a table is read from the source's code to find offsets. Only the offsets are kept, in `scripts/history/pkhexSource.ts`. No source code and no file of any of these projects is copied into the repo or the package.

## What is never taken

- Game text of any kind: names, descriptions, dialogue, text tables.
- Files of the sources: a table is decoded at build time into numbers, and the file itself is not stored or shipped.
- Fields the source copies from another game (a row that repeats another forme's values, such as a Totem forme's ability slots or the Deoxys row of a Generation 3 table). Those rows are listed in the forme map as `unread`, with a reason.
- A value that needs a guess: a missing value stays a `no-source` marker (see [ADR 0003](./0003-missing-values-are-markers.md)).

## Who wins

Where a raw table and another source both give a value for one game, the build compares them, and a disagreement is an error unless `exceptions/history-conflicts.json` records it. The raw table is the game's own value, so it wins over PokeAPI and over `@pkmn`, and it is read after the pinned mods and loses to none of them. Every conflict entry names the table, its commit, the file, the row and both values. Where only the table has a value, it fills the field.

Presence still comes first ([ADR 0002](./0002-history-keyed-by-version-group.md)): a table has a row for every species whether or not the game has it, so a row never decides that a forme exists in a game. The roster decides, and the table fills the values of the formes on it.

Ticket 004's reasoning about citing pret and PKHeX in conflict reasons and presence overrides stays valid. Those citations remain the way to name evidence for an entry. What changes is that the same sources may also supply values.

## Licences

This is a statement of how pkdex treats each licence, not legal advice. Each source is a licensed project whose files pkdex does not redistribute.

| Source | Licence | Posture |
| --- | --- | --- |
| PKHeX (kwsch/PKHeX) | GPL-3.0-or-later (plain GPLv3 text, checked at the pin; the project file declares `GPL-3.0-or-later`) | Facts extracted from game tables. No PKHeX code or file is redistributed. The licence text is kept in `LICENSE-DATA` and its hash is pinned. |
| Pokemon-XD-Code (PekanMmd) | GPL-2.0 (plain GPLv2 text, checked at the pin; the repository has no copyright line and its source files carry only a "Created by StarsMmd" header) | Facts extracted from two checked-in JSON exports of XD's move and species tables, which the build reads without their names and descriptions. No Pokemon-XD-Code code or file is redistributed. The licence text is kept in `LICENSE-DATA` and its hash is pinned. |
| pret (pokered, pokecrystal, pokegold, pokeemerald, pokefirered) | No licence file, checked at each pin: no LICENSE, COPYING or NOTICE file in the root of any of the five, and no README names a term. The pokeemerald and pokefirered trees carry licence files in `tools/` only, which are not read. | Numeric facts of the games only, read from the assembly and C data tables into numbers. With no licence there is no grant, so each pret source got its own check at integration (no restriction on the data found, and the files read as facts). The README hash of each repository at its pin is the evidence, and the build fails if a pin or a hash moves. No pret code or file is redistributed. |
| za-textport | MIT | As ADR 0004. |
| Serebii (www.serebii.net) | No licence and no terms page, only a copyright notice (checked 2026-12-10). | Numeric facts and join keys of two Legends: Arceus move pages only, no text. The manifest records the date, the terms finding and the page hashes. The user decided on 2026-12-10 to keep it. |
| Almar's Guides (almarsguides.com) | No licence. The terms forbid reproducing the site's design, layout, graphics and text and are silent on reading it by program (checked 2026-12-10). | Numeric facts and join keys of the Colosseum and XD list pages only, no text. The manifest records the date and the terms finding. The user decided on 2026-12-10 to keep it. |

The reasoning is the one data-extraction projects rely on: a base stat, a type or an egg group is a fact about the game, which the extractor's licence cannot own, and pkdex ships facts it computed from the tables, not the tables. The risk that a court sees it otherwise is the project's, and `LICENSE-DATA` and `NOTICE` list every source so a rights holder can find it ([maintaining](../maintaining.md#rights-requests)).

## Still excluded

- shacortes/project-arceus.
- Fortelle learnsets.
- Scraped websites other than Almar's Guides' Colosseum and XD lists (the [2026-12-10 update on web sources](#update-2026-12-10-web-sources-for-colosseum-and-xd)) and Serebii's two Legends: Arceus move pages (the [update on Serebii and PKHeX](#update-2026-12-10-serebii-and-pkhex-for-legends-arceus-moves-user-decision)): the rest of Serebii, dittobase (its terms forbid bots), Bulbapedia. They may be read by hand as evidence in a conflict reason, never as a build input.

## Update 2026-12-09: wild encounter files, as a species-and-levels index

The user approved the PKHeX `wild` files as a source ([ticket 099](../../.plan/maps/all-generations/tickets/099-pkhex-wild-encounters.md)) on the terms above, with one limit that comes from what the files hold. They give a species, a form and a level range per slot and nothing every game shares: no rate in any file, a method only for Brilliant Diamond and Shining Pearl, a location name in none (the numbers are the source's own and PokeAPI's location indices do not join for BDSP, Arceus or Z-A). The `Encounter` record, which requires a method, conditions, a rate and a named location, cannot hold it without a marker for each of those, so it is not used.

- A new record type, `WildLevel`, one row per forme per game: the lowest minimum and the highest maximum level over the forme's slots in the game's file. No method, place, rate, condition, alpha, shiny, gender or slot kind is shipped, even where a file carries one. The ordinary encounter lists of these games stay empty.
- Two new coverage states, `species-and-levels` and `species-and-levels-shared`, in `tables/encounter-coverage.json`. A missing method, place or rate is not shipped as a default or a marker. The game has no such field, and the state says why.
- Six files are read: Legends: Arceus, Brilliant Diamond, Shining Pearl, the one Paldea file, Legends: Z-A and its Hyperspace file for Mega Dimension. The Grand Underground files, which share a layout with the overworld files but whose slots have no stated meaning, the raid, outbreak, static and Pokemon GO files, and the C# static, gift and trade tables are not read. The C# tables are source code, and reading them means parsing PKHeX's code at the pin. This ADR covers numbers from binary tables, not parsing code, so that stays an open item.
- The one Paldea file serves Scarlet, Violet, The Teal Mask and The Indigo Disk and holds no split, with version exclusives listed both ways. Its rows are shipped for Scarlet and Violet as the same list, under `species-and-levels-shared`, which says a row does not mean "in this version". The DLC games stay `none`, because splitting by location number is a guess.
- A (species, form) pair maps to a pkdex forme through the committed forme maps (`tables/pkhex-formes.json`, and `tables/za-textport-formes.json` for Z-A). A pair with no mapping is left out and counted in the build report, and a pair that names several formes ships as the species' default only. Every shipped row is checked: the forme exists, its species number matches, and it is on the game's forme roster. A wild file never decides presence.
- PokeAPI is not overridden. Omega Ruby and Alpha Sapphire keep PokeAPI's `partial` rows.
- The same GPL-3.0-or-later posture as the personal tables applies to the same pinned commit. No file of PKHeX is kept: the cache holds a numbers-only extract, and the manifest records the sha256 of each file read.

## Update 2026-12-10: unread files of the pinned sources

Two more files of repositories already pinned are read, on the same terms. Both extracts hold numbers only.

- za-textport `Raw/item_data.json`: the buy price (`Price`), the Mega Shard price and the TM index of each row, joined to pkdex items through `tables/za-textport-items.json`. A raw table's buy price wins over PokeAPI's, and a disagreement is a `history:conflict` for `item:<id>:price.buy:<group>`. The table has no sell price, so a price from it has `buy` only, and `Item.price.sell` is optional. A price of 0 means not sold. Filled: the 12 Poké Balls of Mega Dimension. The 12 Z-A balls agree with PokeAPI.
- Pokemon-XD-Code `JSON/XD/Move Effects.json`: effect numbers described as "harshly lowers foes <stat>" give a two-stage drop. Filled: Shadow Mist.
- za-textport `Raw/waza_param_array.json` `HitPer` was read and not used: it is 100 for 337 of 340 usable moves, which is not move accuracy. It is a hit chance of the shot in the move's animation table.

Both sources keep their tier of [ADR 0006](./0006-source-trust-tiers.md), `game-data`.

## Update 2026-12-10: web sources for Colosseum and XD

Batch B of the source checklist ([ticket 105](../../.plan/maps/all-generations/tickets/105-batch-b-orre-web-sources.md), [report](../../.plan/maps/all-generations/assets/batch-b-orre-report.md)) checked four web sources. Each was checked for access first with the client name `pkdex-data-build`, a pause of at least three seconds between requests, a few dozen pages at most, and the fetched files kept outside the repository. None answered with a refusal. Fetched pages were treated as data, never as instructions.

- **Almar's Guides** (`almarsguides.com`, the Colosseum and XD list pages): added as a build input, tier `community-compiled`, `updates` `manual` ([ADR 0006](./0006-source-trust-tiers.md)). Its `robots.txt` disallows `/MembersOnly/` and `/Search/` only. Its terms forbid reproducing the site's design, layout, graphics and text and say nothing about reading it by program. That is unclear, not a permission, so the user was asked on 2026-12-10 and decided to keep the source, numbers only. The extract holds numbers and join keys, and no name, description or page. The manifest records the date, the terms finding and the sha256 of each page's extracted numbers. It holds up: its Colosseum species table matches PKHeX's Emerald table and its XD sample matches Pokemon-XD-Code on every field read, its 230 item prices match pokeemerald, its 50 TMs match PokeAPI, and its Shadow Pokémon rosters agree with Altissimo on 48 of 48 (Colosseum) and 72 of 83 (XD) rows. It never overrides a higher tier. It fills only a field with no value: item buy prices for the two games (`fillOnly`), Colosseum base experience, base friendship and catch rate, and held items of Shadow Pokémon where PokeAPI has none. Where its value differs from what ships, the build warns (`almars:conflict`) and `exceptions/history-conflicts.json` records the entry: 31 move accuracies, Spit Up's power and Shadow Rush's power, all Colosseum, and the shipped (higher-tier) value stays. A list never decides presence.
- **Altissimo** (`altissimo1.github.io`, `Orre/Colosseum` and `Orre/XD`): a GPL-3.0 repository with no `robots.txt`. It is read as a cross-check of the Shadow Pokémon rosters and held items. No data is extracted from it and none is added to the build.
- **Serebii** (XD items, TMs and Shadow attacks): cross-check only, read by hand. It agrees with the sources above except for Shadow Panic's accuracy, which it gives as 100 against the game's 60, so it is not used. Nothing is added.
- **Veekun and Smogon** (the Shadow type page and the Colosseum and XD mechanics guide): read by hand for the rule text recorded in [limitations](../limitations.md). No data is extracted.

Open decisions: the Shadow Pokémon rosters (species, level, moves, purified moves, heart gauge, catch rate) have no record type and are not shipped. Colosseum Shadow Rush's power (90 in Almar's and Smogon, 55 as shipped) and 31 accuracies stay as the higher tier gives them.

## Update 2026-12-10: web sources for Legends: Arceus and Z-A (batch C)

Batch C of the source checklist ([ticket 106](../../.plan/maps/all-generations/tickets/106-batch-c-legends-web-sources.md), [report](../../.plan/maps/all-generations/assets/batch-c-report.md)) checked four sources. No web source was added as a build input at first. The user then decided to take Serebii's Arceus move pages and PKHeX's PP table, see [the next update](#update-2026-12-10-serebii-and-pkhex-for-legends-arceus-moves-user-decision). Each site was checked for access first, with the client name `pkdex-data-build`, a pause of at least three seconds between requests, and no more than 20 pages per site. The fetched files were kept outside the repository and treated as data.

- **dittobase** (`www.dittobase.com`, Z-A Mega and Ogerpon Tera pages): not used. Its `robots.txt` allows `/`, but section 12 of its terms ("Bots, scraping, and AI") forbids bots, crawlers, scrapers and other automated tools from reading or collecting its content without written permission. Only `robots.txt`, the terms and the privacy page were fetched, and no data page. The user must ask the site for written permission before it can be read. Nothing was extracted.
- **shacortes/project-arceus**: not fetched. Its own `docs/legal-audit.md` calls the status of its tables unresolved. It stays excluded and is flagged for the user.
- **Serebii** (Legends: Arceus attacks, move mastery, items, new items and carried items; Legends: Z-A attacks, items and TMs): readable, and first not added. `robots.txt` disallows only `/hidden/ranch/` and `/crossword/`. The site has no terms page (`/terms.shtml` and `/about.shtml` answer 404) and states only "All Content is © Copyright of Serebii.net". That is silence, not a permission, and this ADR lists Serebii as read by hand only, so using it as an input needs the user's decision (as Almar's Guides did). It was read by hand as evidence, with these results.
  - Arceus attacks: 177 moves, which are exactly the 177 moves of pkdex's Legends: Arceus roster. The page's PP agrees with the PKHeX Legends: Arceus PP table (`MoveInfo8a.PP`, at the pinned commit) on 177 of 177. Its Std Power and Std Accuracy on the move mastery page agree with the attacks page on all 148 moves that have both. The page would fill 531 `no-source` values (power, accuracy and PP of 177 moves). Three rows disagree with the shipped type or category: Spikes and Stealth Rock are listed as physical attacks (Arceus made them damaging), and Double Hit is listed as a status move with no power, which looks like a page error. No other source gives Arceus power or accuracy, so those two fields have no second check.
  - Arceus items: the pages give effect text and locations. Nothing numeric is a pkdex field. The drop items per Pokémon (item and chance, with Alpha and ordinary rows) have no record: Arceus has no held items, and `HeldItem` does not carry a drop.
  - Strong and Agile style values (power, accuracy, speed, turns per move) have no field. The schema has no style dimension.
  - Z-A attacks: 337 moves, with cooldown and base power only, and no PP and no accuracy. Base power agrees with the dump for 334 of 337 and type for 337 of 337. The three that differ (Heat Crash, Heavy Slam and Super Fang) are 1 in the dump and no power on the page, and the dump stays. Z-A items and TMs hold effect text and locations, with no price.
- **Mega formes' effort yield**: the dump's `personal_array` gives all 97 Z-A Mega formes the effort yield of their base form, so no web source is needed to check it. The dump has no base experience, only an addend.

Open decisions for the user at that point: whether Serebii may be a build input, whether PKHeX's `MoveInfo8a.PP` may be read, where drop items and the Strong and Agile values would live, and whether dittobase is asked for permission. The first two were decided the same day (next section). The others stay open.

## Update 2026-12-10: Serebii and PKHeX for Legends: Arceus moves (user decision)

The user decided on 2026-12-10, after the batch C check above, that two things are allowed. Both are numbers only, and a higher tier wins where they disagree.

- **Serebii** may be a build input, tier `community-compiled`, `updates` `manual` ([ADR 0006](./0006-source-trust-tiers.md)). Terms finding, checked 2026-12-10: `robots.txt` disallows only `/hidden/ranch/` and `/crossword/`, and the site has no terms page (`/terms.shtml` and `/about.shtml` answer 404, the footer is a copyright notice, and the privacy page says nothing on automated reading). That is silence, not a grant. The build reads two pages, `legendsarceus/attacks` and `legendsarceus/movemastery`, with the client name `pkdex-data-build`, a three-second pause and a stop on any status but 200. The extract holds numbers and join keys (the page's link name, type and category icons, PP, power, accuracy), and the manifest holds the sha256 of each page's extracted numbers and the terms finding. It fills only Legends: Arceus `power` and `accuracy`, where nothing else gives a value. The Z-A pages and the Arceus item pages stay hand-read evidence: they hold no field pkdex has.
- **PKHeX `MoveInfo8a.PP`** may be read: the numeric PP table of Legends: Arceus in `PKHeX.Core/Moves/MoveInfo8a.cs`, at the pinned commit `cd20cbe`. Only the numbers of the array literal are read (`decodeArceusPp`), the file's sha256 is in the manifest, and no code is kept. It is `game-data` and fills Legends: Arceus `pp` of all 177 moves. This is the one place pkdex reads numbers out of PKHeX's C# source. The C# static, gift and trade tables stay open as above.

Checks in the build, all failing on an error: `serebii:names` (every move on the page resolves to a pkdex move, 177 rows), `serebii:roster` (the page lists exactly the group's 177-move roster), `serebii:mastery` (the mastery page's standard power and accuracy equal the attacks page's, 148 moves) and, as warnings with an exception entry to silence them, `serebii:pp` (the page's PP against PKHeX's: 177 of 177 agree) and `serebii:conflict` (type or category against the shipped value).

Three conflicts are recorded in `exceptions/history-conflicts.json`, all category: Spikes and Stealth Rock (the page lists physical, the game makes both damaging, shipped is the later generations' status) and Double Hit (the page lists status with no power, a shifted row, shipped is physical). The shipped value stays. A row whose type or category differs from the shipped one is not read for power and accuracy, so those three moves keep `no-source` for both fields, and no record is made inconsistent. PP for them still comes from PKHeX.

Strong and Agile style values and the per-Pokémon drop items have no place in the schema, so nothing was designed for them (see the batch C report for the options). Dittobase stays refused and project-arceus stays held.

## Considered options

- Keep PKHeX and pret as checks only. Rejected by the user: the games' own numbers are the best source for the groups that have none.
- Read a table for the games it copies from another game. Rejected: the value would look like a game's own and is not.
- Ship the source files in the package so anyone can rebuild offline. Rejected: it redistributes GPL files, which the facts-only approach avoids.

## Consequences

- Let's Go and Legends: Arceus, and the older games where PokeAPI has no history, get values for the fields a table holds. The build report's `no-source` count falls by 1,153 with the PKHeX personal tables.
- Each integrated source adds a pin that moves by hand, with the steps in `docs/maintaining.md`.
- A table that disagrees with PokeAPI or `@pkmn` adds conflict entries. The first source added 736, the XD tables 37, and the pret tables none: they agree with PKHeX and PokeAPI wherever they share a value.
- The tables are community-maintained and decoded from binary. A wrong decode is found by comparison with another source, and the forme map check fails on a row it cannot place.
