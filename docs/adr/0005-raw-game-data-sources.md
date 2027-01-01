# Raw game data is a value source, as numbers and ids only

pkdex reads the numbers that games and their extractions hold, not only the numbers other databases copied from them. This replaces the rule of [ticket 004](../../.plan/maps/all-generations/tickets/004-source-authority-and-conflicts.md) that pret and PKHeX are "checks only". That rule applied before [ADR 0004](./0004-game-datamine-as-a-source.md) took one datamine in. The user decided on 2026-12-09 that the same approach holds for the sources below.

## Allowed

- PKHeX, `PKHeX.Core/Resources/byte/personal`: the per-game personal tables, integrated first. Its encounter tables (`wild`) follow.
- PekanMmd/Pokemon-XD-Code: Colosseum and XD tables.
- pret disassemblies: pokered, pokecrystal, pokegold, pokeemerald, pokefirered and, to check Berry and contest values, pokeplatinum (no licence file at the pin).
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
| Serebii (www.serebii.net) | No licence and no terms page, only a copyright notice (checked 2026-12-10). | Numeric facts and join keys of two Legends: Arceus move pages, two wild held item lists and two zone lists (species only), no text. The manifest records the date, the terms finding and the page hashes. The user decided on 2026-12-10 to keep it, and extended it to the four batch D pages the same day, to the 75 area pages (ticket 113), to the 153 per-move pages of Legends: Arceus (ticket 114), to the Sword and Shield wild held item list (ticket 115) and to the Champions moves and species pages (tickets 117 and 118). |
| Almar's Guides (almarsguides.com) | No licence. The terms forbid reproducing the site's design, layout, graphics and text and are silent on reading it by program (checked 2026-12-10). | Numeric facts and join keys of the Colosseum and XD list pages only, no text. The manifest records the date and the terms finding. The user decided on 2026-12-10 to keep it. |
| Bulbapedia (bulbapedia.bulbagarden.net) | CC BY-NC-SA 2.5 for the text (checked 2026-12-14). `robots.txt` sets `Crawl-delay: 5` and does not disallow the API. | Numbers and rules read through the MediaWiki API, never from scraped HTML, one request every 5 seconds. No prose is kept or shipped. See the [2026-12-14 update](#update-2026-12-14-bulbapedia-through-its-api-for-gaps-nothing-else-fills). |

The reasoning is the one data-extraction projects rely on: a base stat, a type or an egg group is a fact about the game, which the extractor's licence cannot own, and pkdex ships facts it computed from the tables, not the tables. The risk that a court sees it otherwise is the project's, and `LICENSE-DATA` and `NOTICE` list every source so a rights holder can find it ([maintaining](../maintaining.md#rights-requests)).

## Still excluded

- shacortes/project-arceus.
- Fortelle learnsets.
- Scraped websites other than Bulbapedia through its API (the [2026-12-14 update](#update-2026-12-14-bulbapedia-through-its-api-for-gaps-nothing-else-fills)), Almar's Guides' Colosseum and XD lists (the [2026-12-10 update on web sources](#update-2026-12-10-web-sources-for-colosseum-and-xd)) and Serebii's two Legends: Arceus move pages (the [update on Serebii and PKHeX](#update-2026-12-10-serebii-and-pkhex-for-legends-arceus-moves-user-decision)): the four Serebii pages of [batch D](#update-2026-12-10-encounters-and-held-items-batch-d), the area pages of [ticket 113](#update-2026-12-10-species-by-place-for-scarlet-violet-and-the-dlc-ticket-113), the per-move pages of [ticket 114](#update-2026-12-10-legends-arceus-crit-ratio-from-the-per-move-pages-ticket-114), the Sword and Shield held item list of [ticket 115](#update-2026-12-10-sword-and-shield-wild-held-items-from-serebii-ticket-115), the Champions pages of [tickets 117 and 118](#update-2026-12-12-pokémon-champions-pp-and-abilities-from-serebii-tickets-117-and-118) and no other Serebii page, dittobase (its terms forbid bots), pokemondb and PowerPyx (their terms refuse reuse), Bulbapedia, op.gg (its terms prohibit scraping, [batch E](#update-2026-12-10-history-champions-and-rules-batch-e)). They may be read by hand as evidence in a conflict reason, never as a build input. For Serebii and Almar's Guides, the page limits here end with the [2026-12-27 update](#update-2026-12-27-new-numbers-from-serebii-almars-guides-and-pret).

## Update 2026-12-09: wild encounter files, as a species-and-levels index

The user approved the PKHeX `wild` files as a source ([ticket 099](../../.plan/maps/all-generations/tickets/099-pkhex-wild-encounters.md)) on the terms above, with one limit that comes from what the files hold. They give a species, a form and a level range per slot and nothing every game shares: no rate in any file, a method only for Brilliant Diamond and Shining Pearl, a location name in none (the numbers are the source's own and PokeAPI's location indices do not join for BDSP, Arceus or Z-A). The `Encounter` record, which requires a method, conditions, a rate and a named location, cannot hold it without a marker for each of those, so it is not used.

- A new record type, `WildLevel`, one row per forme per game: the lowest minimum and the highest maximum level over the forme's slots in the game's file. No method, place, rate, condition, alpha, shiny, gender or slot kind is shipped, even where a file carries one. The ordinary encounter lists of these games stay empty.
- Two new coverage states, `species-and-levels` and `species-and-levels-shared`, in `tables/encounter-coverage.json`. A missing method, place or rate is not shipped as a default or a marker. The game has no such field, and the state says why.
- Six files are read: Legends: Arceus, Brilliant Diamond, Shining Pearl, the one Paldea file, Legends: Z-A and its Hyperspace file for Mega Dimension. The Grand Underground files, which share a layout with the overworld files but whose slots have no stated meaning (their species alone are read since [ticket 177](#update-2026-12-23-grand-underground-species-ticket-177)), the raid, outbreak, static and Pokemon GO files, and the C# static, gift and trade tables are not read. The C# tables are source code, and reading them means parsing PKHeX's code at the pin. This ADR covers numbers from binary tables, not parsing code, so that stays an open item.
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

- **Almar's Guides** (`almarsguides.com`, the Colosseum and XD list pages): added as a build input, tier `community-compiled`, `updates` `manual` ([ADR 0006](./0006-source-trust-tiers.md)). Its `robots.txt` disallows `/MembersOnly/` and `/Search/` only. Its terms forbid reproducing the site's design, layout, graphics and text and say nothing about reading it by program. That is unclear, not a permission, so the user was asked on 2026-12-10 and decided to keep the source, numbers only. The extract holds numbers and join keys, and no name, description or page. The manifest records the date, the terms finding and the sha256 of each page's extracted numbers. It holds up: its Colosseum species table matches PKHeX's Emerald table and its XD sample matches Pokemon-XD-Code on every field read, its 230 item prices match pokeemerald, its 50 TMs match PokeAPI, and its Shadow Pokémon rosters agree with Altissimo on 48 of 48 (Colosseum) and 72 of 83 (XD) rows. It never overrides a higher tier. It fills only a field with no value: item buy prices for the two games (`fillOnly`), Colosseum base experience, base friendship and catch rate, and held items of Shadow Pokémon where PokeAPI has none. Where its value differs from what ships, the build warns (`almars:conflict`) and `exceptions/history-conflicts.json` records the entry: 31 move accuracies and Spit Up's power, all Colosseum, and the shipped (higher-tier) value stays. Shadow Rush's Colosseum power is no longer one of them ([tickets 153 and 166](#update-2026-12-23-colosseums-shadow-rush-tickets-153-and-166)). A list never decides presence.
- **Altissimo** (`altissimo1.github.io`, `Orre/Colosseum` and `Orre/XD`): a GPL-3.0 repository with no `robots.txt`. It is read as a cross-check of the Shadow Pokémon rosters and held items. No data is extracted from it and none is added to the build.
- **Serebii** (XD items, TMs and Shadow attacks): cross-check only, read by hand. It agrees with the sources above except for Shadow Panic's accuracy, which it gives as 100 against the game's 60, so it is not used. Nothing is added.
- **Veekun and Smogon** (the Shadow type page and the Colosseum and XD mechanics guide): read by hand for the rule text recorded in [limitations](../limitations.md). No data is extracted.

Open decisions: the Shadow Pokémon rosters (species, level, moves, purified moves, heart gauge, catch rate) have no record type and are not shipped. 31 accuracies stay as the higher tier gives them. Colosseum Shadow Rush's power was also open here; the update for ticket 166 below settles it.

## Update 2026-12-10: web sources for Legends: Arceus and Z-A (batch C)

Batch C of the source checklist ([ticket 106](../../.plan/maps/all-generations/tickets/106-batch-c-legends-web-sources.md), [report](../../.plan/maps/all-generations/assets/batch-c-report.md)) checked four sources. No web source was added as a build input at first. The user then decided to take Serebii's Arceus move pages and PKHeX's PP table, see [the next update](#update-2026-12-10-serebii-and-pkhex-for-legends-arceus-moves-user-decision). Each site was checked for access first, with the client name `pkdex-data-build`, a pause of at least three seconds between requests, and no more than 20 pages per site. The fetched files were kept outside the repository and treated as data.

- **dittobase** (`www.dittobase.com`, Z-A Mega and Ogerpon Tera pages): not used. Its `robots.txt` allows `/`, but section 12 of its terms ("Bots, scraping, and AI") forbids bots, crawlers, scrapers and other automated tools from reading or collecting its content without written permission. Only `robots.txt`, the terms and the privacy page were fetched, and no data page. The user must ask the site for written permission before it can be read. Nothing was extracted.
- **shacortes/project-arceus**: not fetched. Its own `docs/legal-audit.md` calls the status of its tables unresolved. It stays excluded and is flagged for the user.
- **Serebii** (Legends: Arceus attacks, move mastery, items, new items and carried items; Legends: Z-A attacks, items and TMs): readable, and first not added. `robots.txt` disallows only `/hidden/ranch/` and `/crossword/`. The site has no terms page (`/terms.shtml` and `/about.shtml` answer 404) and states only "All Content is © Copyright of Serebii.net". That is silence, not a permission, and this ADR lists Serebii as read by hand only, so using it as an input needs the user's decision (as Almar's Guides did). It was read by hand as evidence, with these results.
  - Arceus attacks: 177 moves, which are exactly the 177 moves of pkdex's Legends: Arceus roster. The page's PP agrees with the PKHeX Legends: Arceus PP table (`MoveInfo8a.PP`, at the pinned commit) on 177 of 177. Its Std Power and Std Accuracy on the move mastery page agree with the attacks page on all 148 moves that have both. The page would fill 531 `no-source` values (power, accuracy and PP of 177 moves). Three rows disagree with the shipped type or category: Spikes and Stealth Rock are listed as physical attacks (Arceus made them damaging), and Double Hit is listed as a status move with no power, which looks like a page error. No other source gives Arceus power or accuracy, so those two fields have no second check.
  - Arceus items: the pages give effect text and locations. Nothing numeric is a pkdex field. The drop items per Pokémon (item and chance, with Alpha and ordinary rows) have no record: Arceus has no held items, and `HeldItem` does not carry a drop.
  - Strong and Agile style values (power, accuracy, speed, turns per move) have no field. The schema has no style dimension. (Tickets 123 and 142 add `Move.styles` for the power, accuracy and speed; turns per move stays unshipped.)
  - Z-A attacks: 337 moves, with cooldown and base power only, and no PP and no accuracy. Base power agrees with the dump for 334 of 337 and type for 337 of 337. The three that differ (Heat Crash, Heavy Slam and Super Fang) are 1 in the dump and no power on the page, and the dump stays. Z-A items and TMs hold effect text and locations, with no price.
- **Mega formes' effort yield**: the dump's `personal_array` gives all 97 Z-A Mega formes the effort yield of their base form, so no web source is needed to check it. The dump has no base experience, only an addend.

Open decisions for the user at that point: whether Serebii may be a build input, whether PKHeX's `MoveInfo8a.PP` may be read, where drop items and the Strong and Agile values would live, and whether dittobase is asked for permission. The first two were decided the same day (next section). The others stay open.

## Update 2026-12-10: Serebii and PKHeX for Legends: Arceus moves (user decision)

The user decided on 2026-12-10, after the batch C check above, that two things are allowed. Both are numbers only, and a higher tier wins where they disagree.

- **Serebii** may be a build input, tier `community-compiled`, `updates` `manual` ([ADR 0006](./0006-source-trust-tiers.md)). Terms finding, checked 2026-12-10: `robots.txt` disallows only `/hidden/ranch/` and `/crossword/`, and the site has no terms page (`/terms.shtml` and `/about.shtml` answer 404, the footer is a copyright notice, and the privacy page says nothing on automated reading). That is silence, not a grant. The build reads two pages, `legendsarceus/attacks` and `legendsarceus/movemastery`, with the client name `pkdex-data-build`, a three-second pause and a stop on any status but 200. The extract holds numbers and join keys (the page's link name, type and category icons, PP, power, accuracy), and the manifest holds the sha256 of each page's extracted numbers and the terms finding. It fills only Legends: Arceus `power` and `accuracy`, where nothing else gives a value. The Z-A pages and the Arceus item pages stay hand-read evidence: they hold no field pkdex has.
- **PKHeX `MoveInfo8a.PP`** may be read: the numeric PP table of Legends: Arceus in `PKHeX.Core/Moves/MoveInfo8a.cs`, at the pinned commit `cd20cbe`. Only the numbers of the array literal are read (`decodeArceusPp`), the file's sha256 is in the manifest, and no code is kept. It is `game-data` and fills Legends: Arceus `pp` of all 177 moves. This is the one place pkdex reads numbers out of PKHeX's C# source. The C# static, gift and trade tables stay open as above.

Checks in the build, all failing on an error: `serebii:names` (every move on the page resolves to a pkdex move, 177 rows), `serebii:roster` (the page lists exactly the group's 177-move roster), `serebii:mastery` (the mastery page's standard power and accuracy equal the attacks page's, 148 moves) and, as warnings with an exception entry to silence them, `serebii:pp` (the page's PP against PKHeX's: 177 of 177 agree) and `serebii:conflict` (type or category against the shipped value).

Three conflicts are recorded in `exceptions/history-conflicts.json`, all category: Spikes and Stealth Rock (the page lists physical, the game makes both damaging, shipped is the later generations' status) and Double Hit (the page lists status with no power, a shifted row, shipped is physical). The shipped value stays. A row whose type or category differs from the shipped one is not read for power and accuracy, so those three moves keep `no-source` for both fields, and no record is made inconsistent. PP for them still comes from PKHeX. *Ticket 114 (2026-12-10) adds evidence:* the moves' own pages repeat the list page. Spikes and Stealth Rock are physical with a crit rate of 4.17% in their Arceus block (and have none in their Sword and Shield block, where both are status moves). Double Hit is a status move with crit rate None in its Arceus block (and 4.17% in its Sword and Shield block). So the list row is not a shifted row, as the first reading of the Double Hit entry said: Serebii gives the same value twice, and a higher tier still has to settle it. The shipped value stays for all three.

Strong and Agile style values and the per-Pokémon drop items have no place in the schema, so nothing was designed for them (see the batch C report for the options). Dittobase stays refused and project-arceus stays held.

## Update 2026-12-10: encounters and held items (batch D)

Batch D of the source checklist ([ticket 107](../../.plan/maps/all-generations/tickets/107-batch-d-encounter-and-held-item-sources.md), [ticket 108](../../.plan/maps/all-generations/tickets/108-wild-zone-record.md), [report](../../.plan/maps/all-generations/assets/batch-d-report.md)) checked five sources. Every site was checked for access first, with the client name `pkdex-data-build` and a pause of at least three seconds between requests. Fetched files were kept outside the repository and treated as data.

- **pokemondb** (`pokemondb.net`, `/location/paldea-<area>`): not used, and no data page fetched. Its `robots.txt` allows `/location/` (crawl delay 2), but its about page answers "Can I use some content from your site?" with "In general, no", says its data display and layouts are protected, and offers no API. Its Scarlet and Violet locations come from Project Pokémon and slp32. That is a refusal, not a silence.
- **Hematite's Grand Underground sheet** (Google Sheets): not used. The CSV export of the first tab is public without a login, and that tab is notes only: the sheet says the table-to-area mapping is a fan theory ("we don't know with 100% certainty where each table is used") and that its data is Kaphotics', which is PKHeX's `bd_underground` and `sp_underground` files at the pin. The other tabs were not found, and nothing was done to find them. The sheet has no terms, and pkdex has no record that could hold a Grand Underground area.
- **PowerPyx Indigo Disk pages** (`powerpyx.com`): not used. `robots.txt` allows all, but its terms of use forbid copying, reproducing or distributing information from the site without written permission, and the data is 243 per-Pokémon pages, above the limit of a few dozen pages.
- **Serebii wild held item lists** (BDSP `holditems`, Scarlet and Violet `wildholditems`): added to the `serebii` source (tier `community-compiled`, `updates` `manual`), numbers and join keys only: the species' national number and key, each item's key and its chance in percent. The BDSP list has 172 species. Its structure was compared by hand with the item slots of PKHeX's `personal_bdsp` at the pin (offsets 0xC, 0xE and 0x10): 172 of 172 species have the same number of slots as the page has items, slot 0 reads 50% and slot 1 reads 5% on every row, and each item key maps to one item number. The 10 species that carry one item in both slots (Lapras, Snorlax, Mew, Shuckle, Miltank, Celebi, Castform, Jirachi, Munchlax, Shaymin) have 90% on the page, which the file cannot confirm and 50% plus 5% does not give, so they have no row. The Scarlet and Violet list has 43 rows of the base game, and PKHeX's Paldea table has no item slots, so it has no cross-check. Oricorio (three rows, one per nectar, with no forme named) has no row. The page names species, so a row goes to the species' base forme through the key and the national number. Result: 179 rows each for Brilliant Diamond and Shining Pearl, 40 each for Scarlet and Violet, and `heldItemCoverage` `present` for the four (`source` `serebii:wild-held-items`). A forme with no row is not thereby item-less, and the notes say so. PokeAPI has no rows for these games, so nothing was overridden. Open: PKHeX's BDSP item slots could replace the page for BDSP as `game-data` if the personal reader gains item fields.
- **Serebii BDSP route pages** (D2, `/pokearth/sinnoh/<route>`): sampled, not added. Seven pages (routes 201, 204, 209, 213, 218, 225 and Eterna Forest) give per version (Brilliant Diamond, Shining Pearl) a method (random, Poké Radar, honey tree, swarm, surfing, three rods), a time of day, a rate, a level range and a named place. All 387 sampled (species, version, level range) rows lie inside the species' range in PKHeX's `encounter_bd` and `encounter_sp` files (387 of 387, none outside). The record would be full, but the schema cannot hold it: a game with encounter rows must be `present` or `partial` and the build errors if it also has wild level rows (BDSP is `species-and-levels`), rows need a PokeAPI location area to sit in (a route-to-area join table), and a full pull is about 75 pages (30 routes and about 45 other areas), above the limit. The user decided to do nothing for now. The options, for a later decision: (a) allow `WildLevel` rows and `Encounter` rows in one game, with BDSP `partial`; (b) replace BDSP's wild levels with the Serebii rows after a full pull; (c) a separate BDSP record keyed by a place string, with no PokeAPI area; (d) leave BDSP as it is. No schema change was made and no further page was pulled.
- **Serebii zone lists** (Legends: Z-A `wildzones`, Legends: Arceus `massoutbreaks`): added, with the new record `WildZone` that the user approved (ticket 108). Species only: the extract keeps the zone number or area key and the species' join keys, no name and no text. Z-A: 20 zones and 171 species. Arceus: 5 areas and 148 species. A row is `{ version, forme, kind, zone }` in `indexes/forme-wild-zones/{formeId}.json`, shipped as `EncounterBlock.wildZones` beside `wildLevels` for the `species-and-levels*` games, which hold rows only for Legends: Arceus and Legends: Z-A. The page names species, so a row goes to the species' base forme when it is on the game's roster and PKHeX's file lists the species' form 0, and to the one roster forme when the base forme is not on the roster and the file lists no form 0. That places nine Hisuian-only species of Legends: Arceus on their Hisuian formes (Avalugg, Basculin (white-striped), Braviary, Growlithe, Qwilfish, Sliggoo, Voltorb, Zoroark, Zorua). Anything else is left out and listed in the build report instead of guessed: Vivillon in two Z-A zones (the roster has two formes and the file has no form 0). Every species is checked against PKHeX's `encounter_za` and `encounter_la` species: all are in the file. Result: 450 rows for 291 formes (223 for Legends: Z-A, 227 for Legends: Arceus).

The terms finding for Serebii is the one of the earlier sections: `robots.txt` disallows only `/hidden/ranch/` and `/crossword/` (read again on 2026-12-10), and the site has no terms page. No conflict with a higher tier arose in this batch, so `exceptions/history-conflicts.json` has no new entry. The source keeps its tier and cadence ([ADR 0006](./0006-source-trust-tiers.md)), and its basis sentence now names the three kinds of list.

## Update 2026-12-10: history, Champions and rules (batch E)

Batch E of the source checklist ([ticket 109](../../.plan/maps/all-generations/tickets/109-batch-e-history-champions-rules.md), [report](../../.plan/maps/all-generations/assets/batch-e-report.md)) checked veekun, Serebii's Champions pages, op.gg and the rule pages of Smogon and Serebii. No source was added as a build input. Every request used the client name `pkdex-data-build` and a pause of at least three seconds. Fetched files were kept outside the repository and treated as data.

- **veekun** (`veekun/pokedex` on GitHub, `move_changelog.csv`, `ability_changelog.csv`): read at commit `cc483e1877f22b8c19ac27ec0ff5fafd09c5cd5b` (the last commit of the repository, 2021-06-22, so it stops at Sword and Shield). The code is MIT, and its README says the data is the property of Nintendo, Creatures and Game Freak and that any use of the data is "at your own legal risk". PokeAPI's own `move_changelog.csv` and `ability_changelog.csv` are derived from the same tables, so they were the comparison. Move changes: veekun has 197 (move, version group) rows and PokeAPI 204. 196 are identical in every column (type, power, PP, accuracy, priority, target, effect, effect chance). PokeAPI has 8 rows veekun lacks (seven Scarlet and Violet PP and power rows and Mind Reader's Diamond and Pearl accuracy), and veekun has one row PokeAPI lacks, Mind Reader's PP of 40 in Black and White, which is wrong (every `@pkmn` generation gives Mind Reader 5 PP) and is exactly the row PokeAPI replaced. Ability changes: 52 rows, identical to PokeAPI's, and each row is an ability number and the version group it changed in, with the change itself written as prose in `ability_changelog_prose.csv`. pkdex ships ability history as text and flags from `@pkmn`, so a row with no value has no field to fill. Result: nothing PokeAPI lacks, so nothing is added and no entry is made in the manifest or `exceptions/history-conflicts.json` (no build input reads veekun). Whether to carry "this ability changed in this group" as a bare fact is a schema decision and is in the report.
- **Serebii Champions pages** (`/pokemonchampions/`: `items`, `newabilities`, `megaabilities`, `updatedattacks`, `giftpokemon`, `moves`, `pokemon`): read by hand as evidence, not extracted. `robots.txt` disallows only `/hidden/ranch/` and `/crossword/`, and the terms finding is the one of the earlier Serebii sections. The pages hold no value that fills a named `no-source` marker. The `item.price` marker of Champions is not on the item page, whose prices are Victory Points, a currency with no field (the Mega Shard price of Z-A was left out for the same reason). The new abilities page lists the eight abilities the `@pkmn` Champions mod already unmarks. Of the Mega abilities page's 43 rows, 37 were read cleanly and agree with the Generation 9 dex on type and ability, and the other six sit in a layout the check could not split (Froslass, Glimmora and the Tatsugiri formes). The usable moves page lists 509 moves and the mod's learnsets 520, the difference being Pound and Struggle on the page and slug spellings. Gift Pokémon (species, ability, nature, stat points, moves) have no record. The updated attacks page (30 moves) agrees with the mod on type and accuracy for all 30 and on power for 28 (Crush Grip is 120 and Hard Press 100 on the page, and the mod gives no fixed power), and differs on PP for 28 (the page gives Champions its own PP scale, and the mod holds PP for Beak Blast only, as 5 against the page's 8). The shipped Champions PP of a move the mod does not name is the Generation 9 value, which is not a `no-source` marker, so these are open questions, not fills (report). Nothing is read by the build.
- **op.gg** (`op.gg/pokemon-champions/abilities`, the source of the 315 abilities): not used. `robots.txt` allows everything outside a few search-engine rules, but the terms of use (`op.gg/lol/policies/agreement`) prohibit "scraping or data mining" and the use of "automated scripts to collect information". One abilities page was fetched before the terms were found and was discarded without being read; nothing was extracted. That is a refusal.
- **dittobase** (the 215 abilities): not touched, as in batch C (its terms forbid bots).
- **The Champions ability count (315 against 215)** cannot be settled from a higher tier. The `@pkmn` Champions mod marks no ability absent, and the carriers in the shipped roster give 237 abilities (318 in the dex, 81 and later 90 that no present forme carries). Neither number is a count of what the game holds, and no higher-tier source says. The 90 stay `unknown` through the `partial` abilities cell, and neither side was chosen.
- **Smogon `rby_gsc_stats`, Serebii effort levels (Legends: Arceus) and Serebii candy and stats pages (Let's Go)**: read by hand for rule text, no data extracted. The rules are in [limitations](../limitations.md#rules-with-no-field-batch-e). Smogon's `robots.txt` has no rule against this page.
- **`gen1jpn` and Japanese Blue**: the pinned mod (`@pkmn/mods` 0.11.2) was read again. What it covers and does not is in [limitations](../limitations.md#rules-with-no-field-batch-e). pkdex still applies it to Red/Green (Japan) only ([ticket 004](../../.plan/maps/all-generations/tickets/004-source-authority-and-conflicts.md)).
- **pret item price tables** (A5: `pokered` `data/items/prices.asm` and `tm_prices.asm`, `pokegold` and `pokecrystal` `data/items/attributes.asm`, `pokeemerald` `src/data/items.h`, `pokefirered` `src/data/items.json`, read at the pinned commits): read, compared with PokeAPI's price rows and not built ([ticket 110](../../.plan/maps/all-generations/tickets/110-pret-item-prices.md)). The tables hold an item's base price, and pkdex's `price.buy` means "what a shop charges, absent where the item is not sold". Where PokeAPI has a buy price, the table agrees on 25 of 25 rows (Red and Blue 4, Gold and Silver 3, Crystal 3, Emerald 8, FireRed and LeafGreen 7). Where PokeAPI has no buy price (the item is not sold), the table still holds a price on 23 of 23 rows with a price (Premier Ball in Emerald and FireRed, TM01 in Gold, Crystal, Emerald and FireRed, TM02 in Emerald and FireRed, Dive Ball in FireRed, and the seven apricorn balls in Gold, Silver and Crystal). Filling `buy` from the tables would put a price on every item no shop sells. Which items a shop sells is in the shop tables, which are other files again (a script list in Red and Blue, a table in Gold, Silver and Crystal, and map script blocks in Emerald, FireRed and LeafGreen) with the TMs and the other prize and bargain shops outside them: in Red and Blue, 36 of the 95 items with a price appear in a shop list. A table row also holds Generation 2's `$9999` placeholder on 38 entries (unused items, Town Map, Poké Flute). Nothing is added. The schema options are in the ticket.


## Update 2026-12-10: a game may hold encounter rows and wild level rows (ticket 111)

The user approved the one schema change that the Serebii survey and batch D (option a of D2) named: a game can hold full `Encounter` rows and the `WildLevel` index at the same time. Until now the build failed (`encounter-coverage`) for a game with both, because the coverage state meant "the wild index stands in for encounter rows".

- A game with both is curated `present` or `partial` in `tables/encounter-coverage.json`, so the status keeps describing the encounter rows, plus `"wildLevels": "own"` or `"shared"` (the same two cases as the two `species-and-levels` states) and a note that cites the wild file. `Game.encounterCoverage` carries `wildLevels`, and the encounter block carries `wildLevels` and `wildZones` for it. No new coverage state: `species-and-levels` and `species-and-levels-shared` stay valid, mean exactly what they meant, and are used by games with no encounter rows. Every game's existing output is unchanged, because no game sets the key today.
- The build rule (`scripts/build/encounters.ts`): wild level rows need a `species-and-levels*` state or a `present` or `partial` state with `wildLevels`; `wildLevels` needs wild level rows, encounter rows and a note; a `species-and-levels*` game with encounter rows still fails, and the message names the new form.
- A forme that has both: the two lists stay separate. A `WildLevel` row is the file's whole summary (every slot, every area, static slots included in the pinned files' own sense), an `Encounter` row is one place, method and level range from the encounter source. Neither is derived from the other, and a forme can have one without the other. Where a source gives an encounter level range, the build checks it against the file's range for the forme and a miss is a conflict (higher tier wins; PKHeX is `game-data`, a web list is `community-compiled`) recorded in `exceptions/history-conflicts.json`.
- PokeAPI is not overridden for a game where it has dense encounter data. Nothing in this section adds a row to such a game.

## Update 2026-12-10: Serebii Paldea encounters checked, not added (ticket 112)

With the rule change above, the user asked for full `Encounter` rows for Scarlet, Violet, The Teal Mask and The Indigo Disk from Serebii's area pages ([ticket 112](../../.plan/maps/all-generations/tickets/112-serebii-paldea-encounters.md), [report](../../.plan/maps/all-generations/assets/serebii-encounters-report.md)). The terms finding is unchanged: `robots.txt` disallows only `/hidden/ranch/` and `/crossword/`, the site has no terms page, and the user's decision to use Serebii as a `community-compiled`, `manual`, numbers-only source stands. Six requests were made (the client name `pkdex-data-build`, three seconds apart), no 403 and no 429.

The data was not added, because two things the brief says to stop on were found. PokeAPI has no location areas for the Paldea region (all 84 of its locations have none), and an `Encounter` needs one. And the area pages list standard spawns as species with a version filter only, with no level range, rate, method or time, so no valid `Encounter` can be built from them. No extract, loader, fixture or table entry was added, and no value was filled in. The coverage of the four games is unchanged. The options are in the report.

## Update 2026-12-10: species by place for Scarlet, Violet and the DLC (ticket 113)

After ticket 112 the user approved the options named in [the report](../../.plan/maps/all-generations/assets/serebii-encounters-report.md) as P2 and S1: a new small record keyed by PokeAPI location with no area, holding species by place, from Serebii's Pokéarth area pages ([ticket 113](../../.plan/maps/all-generations/tickets/113-serebii-places-scarlet-violet.md), [report](../../.plan/maps/all-generations/assets/serebii-places-report.md)). The terms finding is unchanged: `robots.txt` disallows only `/hidden/ranch/` and `/crossword/` (read again at the start of the run), and the site has no terms page. The source stays `community-compiled`, `updates` `manual`, numbers only. The user's decision is recorded here, as for `WildZone` (ticket 108).

- **Requests:** 79 of the 80 allowed: `robots.txt`, the three map indexes (Paldea, Kitakami, Terarium) and 75 area pages (50, 18 and 7). Client name `pkdex-data-build`, at least 3 seconds apart, no 403 and no 429, and no personal or project detail in a request. Only pages that join to a PokeAPI location were fetched: 50 of the 56 Paldea pages in the index (the Great Crater of Paldea, the Zero Gate and Research Stations 1 to 4 do not join), 18 of 18 on Kitakami and 7 of 8 on the Terarium (Blueberry Academy does not join). Nothing was left for a later run. The Terarium locations that PokeAPI has and Serebii has no page for (the four plazas and the League Club Room) have no row.
- **The record:** `WildPlace`, `indexes/forme-wild-places/{formeId}.json`, `{ version, forme, location, kind, level? }`, and `Game.encounterCoverage.wildPlaces: true` for the six games with rows. `location` is a pkdex location ID (a PokeAPI location), there is no area, method, rate or condition, and `level` exists only for `fixed` and `tera` rows (one level each). No new coverage state: the games keep `species-and-levels-shared` (Scarlet, Violet) and `none` (the four DLC games), and a note on each says the place rows are not encounters.
- **What a page gives:** a species list for the area (the filter table, with a form number per species), the area's fixed spawns, and its wild Tera Pokémon battles, each with one level. Trainers, items, Gimmighoul, raid dens and the map markers' positions are not read. The kinds are `wild`, `fixed` and `tera`: the three the pages show. `raid` is not a kind, because a raid den is on the map and not on an area's lists.
- **Version:** the page's map is the whole region and carries Scarlet-only and Violet-only marker layers. A national number is shipped for one game when it has markers in that game's layer and none in the standard layer or the other game's, and for both games of the map otherwise. That is 19 numbers each in Paldea and 2 each in Kitakami and the Terarium. It is the page's version filter, read from the map; the page does not give a version per place, so a row for both games can over-state a place where only one version has the Pokémon.
- **Forme:** the page names a Pokémon by national number and the page's own form number (or sprite suffix). Form 0 is the species' base forme, and every other form is an entry of `tables/serebii-names.json` (`placeForms`, `placeTags`), with a reason. Cosmetic looks map to the species' one forme (seasons, seas, patterns, the Meteor Form's colours). Nothing is guessed: a form with no entry fails the build, and an entry no page uses fails it too.
- **Checks:** `serebii:places-rows`, `serebii:places-names`, `serebii:places-roster` and `serebii:places-pkhex` (see `scripts/history/wildPlaces.ts`). Every forme of a row is on the forme roster of its version group (0 disagreements). PKHeX's Paldea wild file is `game-data` and wins for `wild` rows: 13 formes the pages list as wild at a place that the file has no row for (Cacturne, Hippowdon and Sandaconda at Asado Desert; Dragonite, Spiritomb and Tsareena in the north; Toxapex at the East Paldean Sea; Swanna, Vikavolt and Snorlax on Kitakami; Magnezone, Haxorus and Malamar in the Terarium) have no `wild` row there. They are 13 entries in `exceptions/history-conflicts.json` (`forme:<forme>:places:<group>`), each citing this section. The file has no static encounters, so `fixed` and `tera` rows are not checked against it.
- **Result:** 5,827 rows for 554 formes (4,589 `wild`, 1,018 `fixed`, 220 `tera`): Scarlet 1,610, Violet 1,622, The Teal Mask 870 and 873, The Indigo Disk 426 each.
- **Extract:** the numbers the build keeps (national number, form number or suffix, level, the two version lists and the area page's file name as join key) are cached in the source cache (`serebii/`) and as the `serebii` fixture. The manifest records one SHA-256 per map (`places/paldea`, `places/kitakami`, `places/terarium`). No name, text, map image or page is kept.
- **Not approved, not touched:** dittobase, pokemondb, PowerPyx, op.gg, project-arceus, and Serebii's `/pokearth/hisui/*`.

## Update 2026-12-10: Legends: Arceus crit ratio from the per-move pages (ticket 114)

The user approved filling `critRatio` of the Legends: Arceus moves from Serebii's per-move pages ([ticket 114](../../.plan/maps/all-generations/tickets/114-arceus-crit-ratio.md), [report](../../.plan/maps/all-generations/assets/serebii-fills-report.md)), with a larger pull than earlier tickets (up to 170 page fetches for the whole task, one run). The terms finding is unchanged: `robots.txt` disallows only `/hidden/ranch/` and `/crossword/` (read again at the start of the run), and the site has no terms page. The source stays `community-compiled`, `updates` `manual`, numbers only.

- **Pages:** the 153 moves whose Arceus `critRatio` was `no-source`, each at `/attackdex-swsh/<slug>.shtml` (the slug is the link name of the attacks page, which has a hyphen for a few moves), a page that holds the move's Sword and Shield data and, from `name="legendsdetails"` on, its Legends: Arceus data, each with a base critical hit rate in percent for the standard style (a Strong style value after it is not read). Requests for the moves: 159 of the 170 allowed for the whole task: `robots.txt`, the attacks page (for the link names), 153 per-move pages, three first tried on the `attackdex-sv` folder (their page there has no Arceus block, and the `attackdex-swsh` page of the same name has), and one request answered 404 (a slug guessed without its hyphen). The Sword and Shield held item list of ticket 115 is the 160th. Client name `pkdex-data-build`, at least 3 seconds apart, no 403 and no 429, and nothing about the project in any request.
- **Rule:** `critRatio` is `@pkmn`'s, the critical-hit stage plus one: 1 for the base stage, 2 for one stage up. The page's rate in percent reads 4.17 (1 in 24, stage 0) as 1, 12.5 (1 in 8, stage 1) as 2, and None on a status move as 1 (what pkdex holds for every status move). `CRIT_RATIO_OF_PERCENT` in `scripts/history/serebii.ts` is this table and nothing else: a rate that is not in it (50, 100) is an error and not a guess, because stage 2 needs a decision and pkdex holds an always-critical move (`willCrit`) as ratio 1 with no flag. No 50 or 100 appears in the 153 pages.
- **Check of the rule:** the Sword and Shield block of each page, read through the rule, equals `@pkmn`'s Generation 8 `critRatio` for all 144 of the 153 moves that Sword and Shield has (the other nine are not in the game: Bubble, Dark Void, Hidden Power, Ice Ball, Judgment, Mud Bomb, Ominous Wind, Seed Flare and Silver Wind). The build repeats this (`serebii:crit-rule`) and fails on one miss. In Sword and Shield, None appears on exactly the 24 status moves of the set, and `@pkmn` holds each at 1. For the moves whose crit stage is known and unchanged, the check is on the Arceus block itself: 148 of the 153 have the same rate in their Arceus and Sword and Shield blocks (125 with a rate, 23 with None), 142 of those 148 are in the shipped Generation 8 or 9 data (the other six are not in either), and the rule gives the shipped stage on 142 of 142, with no miss. Where a miss would have appeared the fill was to stop, and none did.
- **What changed in the game:** Dragon Claw and X-Scissor read 12.5% in Arceus and 4.17% in Sword and Shield, ratio 2 against the shipped 1, so those two moves get a Legends: Arceus overlay of `critRatio` 2. They are the only ones, and no higher tier gives an Arceus crit rate, so this is not a conflict.
- **Not read:** Spikes, Stealth Rock and Double Hit keep `no-source`: the page's category disagrees with the shipped one (the conflicts above), so, as for power and accuracy, the row describes another move than the record does. The build compares the per-move block's type and category with the attacks page's row (`serebii:crit-rows`) and with the shipped record before it reads a rate.
- **Result:** 150 of 153 filled. 148 equal the shipped value, so they carry no overlay and no marker (the group inherits it), and two (Dragon Claw, X-Scissor) hold a value. The fixture build's `no-source` count falls from 10,085 to 9,935. 23 of the 150 are status moves read through None.
- **Extract:** one row per move (the key, the type and category of the Arceus block and the two rates), cached in the source cache and as the `serebii` fixture. The manifest records one SHA-256, `arceus/crit`. No name, text or page is kept.
- **Not approved, not touched:** dittobase, pokemondb, PowerPyx, op.gg, project-arceus, and Serebii's `/pokearth/hisui/*`.

## Update 2026-12-10: Sword and Shield wild held items from Serebii (ticket 115)

The user approved a Sword and Shield wild held item fill from Serebii's list page ([ticket 115](../../.plan/maps/all-generations/tickets/115-swsh-wild-held-items.md), [report](../../.plan/maps/all-generations/assets/serebii-fills-report.md)), added like the Brilliant Diamond, Shining Pearl, Scarlet and Violet lists of batch D and cross-checked against PKHeX the way batch D did. The terms finding is unchanged (`robots.txt` disallows only `/hidden/ranch/` and `/crossword/`, read again at the start of the run, and the site has no terms page). The source stays `community-compiled`, `updates` `manual`, numbers only.

- **Page:** `/swordshield/holditems.shtml`, one request (the 160th of the 170 allowed for the whole task), client name `pkdex-data-build`, no 403 and no 429. 217 rows: one per species or form, each with the national number, a species key, the form icon's suffix for an Alolan or Galarian form, and each item's key with its chance in percent. The extract is numbers and join keys only. The manifest records one SHA-256, `swsh/holditems`.
- **Forms:** the page's icon names the form (`027-a` for Alolan Sandshrew). The suffix is kept as `tag`, the icon's number must equal the row's national number (the parse fails otherwise), and `tables/serebii-names.json` `heldForms` maps each number and suffix to a forme with a reason: 11 entries (Alolan 27, 28, 37, 38, 50, 51, 52, 53 and 105, Galarian 83 and 110). A row with no tag goes to the forme whose key is the row's key, as in the other lists.
- **Cross-check against PKHeX:** the item slots of `personal_swsh` (0xC at 50%, 0xE at 5% and 0x10 at 100%) were compared with the page row by row, with the form table (0x1E, 0x20) for the form rows. 208 of 217 rows agree on the number of items, the chances and the item (each item key maps to exactly one item number and the reverse). The nine others (Lapras, Snorlax, Mew, Shuckle, Miltank, Celebi, Jirachi, Munchlax, Volcarona) carry one item in two slots, the page gives 100% for them and the table does not confirm it, as for the 90% rows of Brilliant Diamond and Shining Pearl. They are skipped (`heldSkip`, `swsh:<key>`) and named in the notes. The script is `.plan/maps/all-generations/assets/115-swsh-held-slot-check.py`. The build checks the page's chances (5, 50 or 100), the row count, the names, the form entries and the roster, but not the table: PKHeX's table is not read for items in the build.
- **DLC:** the page lists no species of The Isle of Armor or The Crown Tundra (its highest national number is 879), and no row is marked as DLC, so no DLC row exists on it. The two packs' four games stay `not-in-sources` in `tables/held-item-coverage.json`. Sword and Shield are `present`, with `source` `serebii:wild-held-items`.
- **Result:** 226 rows each for Sword and Shield (208 formes). PokeAPI has no rows for the games, so nothing was overridden and no conflict was recorded. One item key needed a name map entry (`prettyfeather` is Pretty Wing).
- **Not approved, not touched:** dittobase, pokemondb, PowerPyx, op.gg, project-arceus, and Serebii's `/pokearth/hisui/*`.

## Update 2026-12-12: Pokémon Champions PP and abilities from Serebii (tickets 117 and 118)

The user approved a larger pull (up to 800 page fetches) to settle two Champions gaps from Serebii ([ticket 117](../../.plan/maps/all-generations/tickets/117-champions-pp.md), [ticket 118](../../.plan/maps/all-generations/tickets/118-champions-abilities.md), [report](../../.plan/maps/all-generations/assets/champions-pp-abilities-report.md)). The terms finding is unchanged: `robots.txt` (read again on 2026-12-12) disallows only `/hidden/ranch/` and `/crossword/`, and the site has no terms page. The source stays `community-compiled`, `updates` `manual`, numbers only. Requests: 318 of the 800 allowed (`robots.txt`, the usable moves page, the updated attacks page, the Pokémon index, 254 species pages and 60 per-move pages read by hand), client name `pkdex-data-build`, at least 3 seconds apart, no 403 and no 429.

**Champions PP (ticket 117).** The usable moves page (`/pokemonchampions/moves.shtml`, 520 moves) gives each move's PP, power and accuracy. The evidence, checked before anything was filled:

- The `@pkmn` Champions mod (`@pkmn/mods` 0.11.2, the higher tier) holds the PP rule as code in its `scripts.ts`: `init` cuts every move's PP above 20 to 20, and `calculatePP` returns `(PP / 5 + 1) * 4` for a move that takes PP boosts, which is 8, 12, 16 and 20 for a base PP of 5, 10, 15 and 20. Applied to the mod's own `pp` where its move row has one and to the Generation 9 value otherwise, the rule gives the page's PP on **520 of 520 moves**. The page differs from Generation 9 on 423 of them (the other 97 already had that PP: a Generation 9 PP of 20, or a PP of 1).
- The mod's 15 literal `pp` rows are rule inputs, not displayed PP: Protect, Baneful Bunker, Spiky Shield, Strength Sap, Wish, Sandstorm, Snowscape and Beak Blast hold 5 (the rule gives 8, which is the page's value) and Night Slash holds 20 (the page's value). Until now the build wrote those literals as Champions PP, so nine of the ten moves with a Champions overlay had a PP the game does not show (Protect showed 5 against 8). Reading them as inputs is why there is no conflict to record: no sourced higher-tier value differs from the page.
- The updated attacks page (30 moves) repeats the usable moves page for Champions on 30 of 30 and gives `@pkmn`'s Generation 9 PP in its Scarlet and Violet row on 30 of 30; 28 of the 30 differ between the two games.
- The page agrees with the shipped (mod) type, category and accuracy on 520 of 520 and with power on 518 of 520.
- 60 per-move pages (all 30 updated moves, nine mod-PP moves and 22 more across the four PP classes) were read by hand and not kept: PP and accuracy equal the list on 60 of 60, and power on 59 (Spit Up shows 1 on its page and none on the list).

Fill: `history.champions.pp` of a move is the page's PP. Five roster moves are not on the page (Forest's Curse, King's Shield, Power Shift, Soft-Boiled and Spore); they take the mod's rule, which the 520 agreements verify. Of the 525 Champions roster moves, 427 now have an overlay (423 from the page and 4 from the rule, since Forest's Curse keeps 20). No `no-source` marker is written and none is removed: before this fill the Champions PP of a move the mod was silent on was the Generation 9 value, copied and not sourced. That is how an unsourced shipped value is represented: it is not a source's value, so no source is overridden. The overlay is written where the Champions value differs from the snapshot, as for every group, and the new value is `community-compiled` where the page gives it. The build checks the page against the rule on every move (`serebii:champions-pp-rule`, an error on one miss), so the rule and the page cannot give different values without the build failing. Crush Grip (120) and Hard Press (100) have a fixed power on the page and none in the shipped data; the shipped value stays and two entries in `exceptions/history-conflicts.json` record it (power is not part of this fill, and no higher tier states it). Checks: `serebii:champions-names`, `-roster`, `-pp-rule`, `-updated` and `-conflict`.

**Champions abilities (ticket 118).** The Pokémon index (`/pokemonchampions/pokemon.shtml`) links 254 species pages (`/pokedex-champions/<species>/`), and each lists the abilities of every form block. The union over the 254 pages is **228 abilities**. That is exactly the 228 abilities pkdex reads `present` for Champions, which are the abilities its present formes carry through the mod's dex (the 7 abilities the mod adds, Special Order and the Generation 9 slots of the roster). Per species, the page's set equals the set of pkdex's present formes on **254 of 254**. None of the 90 abilities that read `unknown` is listed on any page. So both sources say 228, and neither the 315 of op.gg nor the 215 of dittobase (neither may be read) matches. Nothing is filled: no `unknown` ability is confirmed present. The 90 stay `unknown` ([ticket 088](../../.plan/maps/all-generations/tickets/088-champions-unheld-abilities.md) rule: the roster is not a positive statement of absence, and a community-compiled list is not a closed game table). No conflict arose. Checks: `serebii:champions-species`, `-abilities` and `-carriers` (warnings, silenced only by an entry in the exceptions).

- **Extract:** numbers and join keys only (the move's link name, type, category, PP, power, accuracy; each form block's heading squashed and its ability link keys), cached in the source cache (`serebii/`) and as the `serebii` fixture. The manifest records `champions/moves`, `champions/updatedattacks`, `champions/pokemon` and `champions/abilities`. No name, text or page is kept.
- **Not approved, not touched:** dittobase, pokemondb, PowerPyx, op.gg, project-arceus, and Serebii's `/pokearth/hisui/*`.

## Update 2026-12-14: Bulbapedia, through its API, for gaps nothing else fills

The user approved Bulbapedia as a source on 2026-12-14 ([ticket 119](../../.plan/maps/all-generations/tickets/119-bulbapedia-source.md)), for the data gaps no source of the tiers above fills. This update adds the source and the rules for reading it. It adds no fill: each ticket that reads a page adds that page and its extractor.

**What is read.** The current wikitext of named pages, through the MediaWiki API (`https://bulbapedia.bulbagarden.net/w/api.php`, `action=query&prop=revisions&rvprop=ids|content&rvslots=main`, redirects followed). Rendered or scraped HTML is never read. Pages checked to exist on 2026-12-14: List of moves in Pokémon Legends: Arceus, List of moves in Pokémon Legends: Z-A, Shadow move, List of Shadow Pokémon, Status condition, Effort level, Grit, Plus Move, List of Pokémon in Pokémon Champions, Sinnoh Route 201 and the other Brilliant Diamond and Shining Pearl route pages, Grand Underground, and the catch rate, friendship, experience type and gender ratio lists. `BULBAPEDIA_PAGES` in `scripts/history/bulbapediaSource.ts` is the list the build reads, and a fill ticket adds each page to it.

**What is taken.** Numbers and rules only, plus the short names that join a row to a pkdex id. No prose of any kind is copied into the cache, the fixtures or shipped data: no description, no sentence, no wiki markup. The cache holds each page's extract and its revision id, never its wikitext, and `proseProblems` refuses an extract with a string over 40 characters, a sentence break or markup. That check catches a careless extractor and does not prove nothing is copied, so a fill ticket's audit reads its extract as well.

**Licence.** The text is CC BY-NC-SA 2.5. A number or a rule is a fact about a game, and the licence covers Bulbapedia's text and its arrangement, not the facts. The reasoning is the same as for the GPL sources above: pkdex reads facts and ships facts it computed, and ships no text or file of the source. The NonCommercial and ShareAlike terms attach to a copy or adaptation of the text, and none is made. The risk that a court sees it otherwise is the project's, as for the sources above. The first ticket whose value ships adds the licence text to `LICENSE-DATA`. `NOTICE` already credits the source.

**Trust.** Tier `community-compiled`, updates `manual` ([ADR 0006](./0006-source-trust-tiers.md)). A volunteer wiki is one editor's reading at a time, so a value it fills is cross-checked against a higher tier wherever one exists, as a `history:conflict` if they differ. A value with no higher-tier check says so in the fill ticket's report, and the build never lets the page overrule a higher tier.

**Access.** One request every 5 seconds from one process (`createThrottle`, shared by the whole build), under the client name `pkdex-data-build`, which names the tool and nothing about the project or its maintainers. `robots.txt` is read first: the build refuses the API if it is disallowed or if the site asks for a longer delay than 5 seconds. Any status other than 200 stops the fetch, and a refusal is never retried. Each page is cached on its own, so adding a page requests only that page.

**Checked 2026-12-14:** `robots.txt` has `Crawl-delay: 5` in its `*` group, and a live read of `Shadow move` through the API returned its wikitext and revision id with requests 5 seconds apart. Nothing from that read is kept.

**Filled from it, effort levels (ticket 124).** The Effort level and Grit pages fill `effort-levels.json`: the starting effort level by IV, the Grit item bands and the multiplier of each level, numbers only. The multiplier, the IV thresholds and the highest level are cross-checked against PKHeX's `PKHeX.Core/PKM/Interfaces/IGanbaru.cs` at the pinned commit (`GanbaruMultiplier`, `GetBias`, `TrueMax`, numbers read as for `MoveInfo8a.PP`, no code kept), and the build fails if they differ. The Grit bands have no higher tier: PKHeX holds no item band, so the two Bulbapedia pages are checked against each other and the bands are `community-compiled` with no higher-tier check. The stat formula is documented, not shipped, and the extractor guards only the page's effort level bonus fraction and its `+ ELB` term (the base formulas are not guarded).

## Considered options

- Keep PKHeX and pret as checks only. Rejected by the user: the games' own numbers are the best source for the groups that have none.
- Read a table for the games it copies from another game. Rejected: the value would look like a game's own and is not.
- Ship the source files in the package so anyone can rebuild offline. Rejected: it redistributes GPL files, which the facts-only approach avoids.

## Consequences

- Let's Go and Legends: Arceus, and the older games where PokeAPI has no history, get values for the fields a table holds. The build report's `no-source` count falls by 1,153 with the PKHeX personal tables.
- Each integrated source adds a pin that moves by hand, with the steps in `docs/maintaining.md`.
- A table that disagrees with PokeAPI or `@pkmn` adds conflict entries. The first source added 736, the XD tables 37, and the pret tables none: they agree with PKHeX and PokeAPI wherever they share a value.
- The tables are community-maintained and decoded from binary. A wrong decode is found by comparison with another source, and the forme map check fails on a row it cannot place.

**Read from it, the Arceus effort value rule (ticket 155).** The Effort values page's Generation VIII section says that Legends: Arceus still adds effort values after a battle. The extract is the list of version group ids the sentence names, and the mechanics check `mechanics:arceus-effort-values` holds the `present` state of `effortYield` to it. No higher tier states the rule.

## Update 2026-12-14: Legends: Arceus move effects from Serebii and Bulbapedia (ticket 121)

The first fill from the Bulbapedia source of the update above. Two pages state the effect of each Legends: Arceus move in a sentence: Serebii's attacks and new attacks pages and Bulbapedia's `List of moves in Pokémon Legends: Arceus` (page id `legends-arceus-moves`, read through the API as the update above sets). The build reads each sentence with `scripts/history/arceusEffects.ts` and keeps only what the reading comes to: the statuses named (burn, paralysis, poison, frostbite, drowsy) as `ailments` rows with a target, and, for `statChanges`, `drain`, `recoil`, `heal` and `multihit`, whether the effect is present. The sentence is never cached or shipped, from either site. A sentence the rule does not know leaves the whole move unread.

**Trust and checks.** Both are `community-compiled`. A value ships only where both sources list the move and the two readings agree. A move one source lacks, or a disagreement, leaves every effect field of the move `no-source`; the build fails on each disagreeing move (`history:conflict`, key `move:<id>:effects:legends-arceus`, ticket 133) until `exceptions/history-conflicts.json` records the key, which keeps the move `no-source`; the build does not write the entry itself, a person adds it with the reason. A live read on 2026-12-14 found 177 moves, no disagreement, and 2 moves unread (Mystical Power and Spring-tide Storm). The sentences give no stage count, fraction or chance, so those numbers stay `no-source`. **No higher-tier check.** No source of a higher tier holds Legends: Arceus move effects, so the values are checked only by the two sites against each other, and by a scratch comparison of the rule with the Generation 8 and 9 values of moves that exist there (drain 172 of 177 agree, recoil 173, heal 171, multihit 175, statChanges 158; the differences are real changes in this game, such as Quick Attack raising Speed). Ailments and `ohko` have no such comparison. Serebii's accuracy 101 on seven never-misses sentences is the never-miss marker (Bulbapedia shows none for them) and the build already reads it as `always`. The magnitudes and chances: PKHeX's move table, a follow-up ticket (answered by the ticket 132 update below: it holds none).

## Update 2026-12-14: PKHeX holds no Legends: Arceus move effect numbers (ticket 132)

Ticket 121 left the stat stage, drain, recoil, heal and multihit magnitudes and every secondary-effect chance of Legends: Arceus moves as `no-source` and asked whether PKHeX's move table holds them. It does not. At the pinned commit `cd20cbe`, `PKHeX.Core/Moves/MoveInfo8a.cs` holds two arrays: `PP`, which the build already reads, and `DummiedMoves`, a bit set of moves that cannot be used in the game. All 16 files of `PKHeX.Core/Moves/` were read: none holds recoil, drain, heal, stat stage, ailment, chance or effect data (a search of them for those words finds one comment in `MoveInfo7b.cs`, a Let's Go file); they hold PP, dummied-move and (for some games) type tables, an allowed-move list and a Pokémon GO series map. The Resources folder was checked by file listing only, and holds the personal, level-up, egg-move, evolution and research tables, the legality data and text, with no file named for a move table. The C# outside `Moves/` was not searched, so this settles the move table the ticket asked about, not every file of PKHeX. So no marker is filled and nothing changes in the build; there is no agreement to check against the sentences ticket 121 read. The fields stay `no-source`, the gaps row stays confirmed, and a manual fill or a source not yet approved is what remains.

## Update 2026-12-14: Legends: Z-A move cooldowns from Bulbapedia (ticket 126)

The second fill from the Bulbapedia source. `List of moves in Pokémon Legends: Z-A` (page id `legends-za-moves`, read through the API as the update above sets) lists each move's power, duration, cooldown, wind-up and execution frames and range. The build reads `scripts/history/zaMoves.ts` and keeps three numbers per base row: the move number (the table's first cell, which is the move's `num`), the power cell and the cooldown. Names, type and category templates, duration, frames and range are not kept.

**Field.** `Move.cooldown?: number`, a `@history` field with no snapshot value. The `legends-za` and `mega-dimension` overlays carry it and no other group does. The page states no unit, so the field says none.

**Trust and checks.** Bulbapedia is `community-compiled`. A cooldown ships only where the row's power agrees with the za-textport dump's power for the same move number (a dump power of 0 or 1 reads as a dash). The live read, revision 4682830 of 2026-12-14, has 340 base rows and the dump has 340 moves: all 340 match by number and all 340 powers agree, so every Z-A move ships its cooldown. A move with no row, a power conflict, or no dump row gets a `no-source` marker, and `zaCooldowns().powerConflicts` lists the conflicts. The cooldown itself has no higher-tier check: the dump's move table has no cooldown column the build reads, so the value rests on this one page.

**Variants.** The Plus Move variants (move number plus 1000) and the Rogue Mega Evolution boss variants (plus 2000) are rows of the same table with their own power, cooldown and frames. They are not shipped. pkdex has one record per base move, and a variant is the same move in a different mode with no move ID of its own in any other source, so its values would need a field shape the map had not chosen. The extractor dropped rows from number 1000 up. The 2026-12-16 update (ticket 134) reads them and chooses the shape.

## Update 2026-12-14: Legends: Arceus style values (ticket 123)

The Agile and Strong styles of Legends: Arceus give a move its own power and accuracy. Bulbapedia's `List of moves in Pokémon Legends: Arceus` (page `legends-arceus-moves`, extract version 2) lists them beside the standard values, and Serebii's move mastery page repeats the Agile power, Strong power and Strong accuracy for every move that deals damage.

**Field.** `Move.styles?: { agile?: { power }, strong?: { power?, accuracy: number | 'always' } }`, a `@history` field with no snapshot value, `@source bulbapedia > serebii`. Only the `legends-arceus` overlay carries it. The Agile style's accuracy equals the standard style's on Bulbapedia, whose Standard and Agile accuracy share one column (Serebii's table has no Agile accuracy column), so it has no field. A field per style under the move keeps the shape small and leaves the standard style's values where they are.

**Rule.** Bulbapedia's row is read first. Its Standard power and accuracy must equal the shipped values (Serebii's attacks page; PKHeX's Arceus table gives PP only, as read in ticket 132: the pinned `MoveInfo8a` holds the PP array and the dummied moves, no power, accuracy or effects), else the move is `no-source`. Where Serebii has the move's Power & Accuracy table, its Agile power, Strong power and Strong accuracy must equal Bulbapedia's (a Strong accuracy of 0 is skipped, 101 reads as `always`), else `no-source`. A status move has no Serebii table, so its Strong accuracy is Bulbapedia's alone; [limitations](../limitations.md#style-values) names the seven moves. A move with no Agile or Strong power and a Strong accuracy equal to the standard one ships nothing.

**Live read.** Revision 4682828 of the Bulbapedia page, 177 rows, and 148 Serebii tables. No power or accuracy differs. Of the 153 moves in the group, 133 ship styles, 3 are `no-source` (Spikes, Stealth Rock and Double Hit already have no trusted standard power or accuracy) and 17 ship none.

**Not shipped.** The styles' speed values (the mastery page's Speed Value tables). Ticket 142 ships them, below.

## Update 2026-12-16: Legends: Arceus style speed values (ticket 142)

The turn order a style gives a move is its action time modifier: a signed number added to the user's action time (the next turn comes later the higher it is, and sooner the lower), and for a move with a target another number added to the target's. Serebii's move mastery page holds them in each move's Speed Value table (Agile, Std and Strong speed for the user, and Target Speed and Agile Target Speed for the target). Bulbapedia's `Action speed` page (page `action-speed`, extract version 1, the section "List of moves by action time modifier") lists the same five numbers per move, with the target's Standard and Strong values in one column. Both are third-party compilations; PKHeX's pinned `MoveInfo8a` holds no such table (ticket 132), so there is no higher tier to check them against and the report says so.

**Field.** `Move.styles.actionTime: { user: { standard, agile, strong }, target?: { standard, agile } }`, `@source bulbapedia > serebii`, in the `legends-arceus` overlay with the rest of `styles`. `target.standard` is the Standard and the Strong styles' value (one shared column on Bulbapedia, one `Target Speed` cell on Serebii). A move whose Serebii table lists no target values (21 of the 177) reads 0 and 0 on Bulbapedia, so it ships no `target`. Not every status move is one: the status moves with a target value ship it. The field sits beside `agile` and `strong` rather than inside them because the Standard style needs a place for its own value (the status moves' Standard values are not 0) and because a status move has an Agile value but no Agile power.

**Rule.** Both pages must agree on all five numbers, else the move's whole `styles` is a `no-source` marker, as for a power conflict. A move Bulbapedia's action speed list does not name is `no-source` too. Every move whose other style values were checked now also ships its action time, including the 17 moves that shipped no `styles` before.

**Live read.** Bulbapedia `Action speed` revision 4614232 (177 rows) and Serebii's 177 Speed Value tables (156 with target values, 21 without). The same 177 moves on both pages, no value differs.

## Update 2026-12-16: Legends: Z-A Plus Move and Rogue Mega Evolution variants (ticket 134)

Ticket 126 left the variant rows of the Legends: Z-A move list unread. This update reads them from the same page and sets how they ship.

**Shape.** A variant is a field of the move, as `Move.styles` is for Legends: Arceus, and not a record. It has no move ID in any other source, a Pokémon learns the base move, and a record of its own would put a second ID in the presence, learnset and ID tables for a move that is the base move in another mode. `Move.plusMove` and `Move.rogueMega` are `@history` fields of one `MoveVariant` shape (`power`, left out where the variant has none, and `cooldown`). They live in the `legends-za` and `mega-dimension` overlays and nowhere else, as two fields so a marker can cover one variant without the other.

**Read.** `extractZaMoves` keeps every row under its base number and variant (`base`, `plus` for number plus 1000, `rogue` for plus 2000). The Bulbapedia page version is 2. A row the page repeats word for word is kept once (the page lists the Rogue row of move 304 twice), and a repeat that differs fails the build. The dump reader keeps the `Power` of the `ExtentionType` 1 row (the Plus Move) and `ExtentionType` 2 row (the Rogue Mega Evolution) of each usable move, with the same rule for a repeated row (the dump also repeats move 304). The dump cache key carries `v2`.

**Trust and checks.** The rule of ticket 126 holds: a variant ships only where the page power agrees with the dump's power for the same variant row (equal for Rogue, 1.2 times the dump's for Plus Move, as ticket 152 settles below; a dump power of 0 or 1 reads as a dash), and the cooldown rests on the page. The live read of revision 4682830 (2026-12-16, dump commit as pinned) has 340 Plus Move and 106 Rogue rows on the page (105 distinct moves, 104 of them usable), and 340 Plus and 111 usable Rogue rows in the dump.
- Rogue Mega Evolution: all 104 usable page rows agree with the dump and ship power and cooldown. 7 moves (40, 84, 86, 202, 341, 670, 710) have a dump row and no page row and hold a `no-source` marker. A move with neither has no `rogueMega` key.
- Plus Move: the page and the dump agree on the 87 moves with no power (the field holds the cooldown alone). On the 253 damaging moves the dump's variant row repeats the base move's power (339 of 340), and the page's power is 1.2 times the dump's variant row in every one of the 253 cases. Ticket 134 held these 253 as `no-source`. Ticket 150 settled that the 1.2 is Bulbapedia's stated Plus Move damage bonus, and ticket 152 ships the dump's variant-row power for them, so all 340 Plus Move values ship. The build holds a 253 value as agreeing only where the page power times 10 equals the dump power times 12; a move where it does not holds a `no-source` marker. The multiplier is a docs limitation and not a field: 1.3 applies when the hit is super effective, and both figures rest on Bulbapedia alone (PKHeX has only Plus record legality, and no higher-tier source states them).

**Not shipped.** Duration, frames and range columns of every row stay with ticket 135. The Plus Move damage multiplier is not applied (ticket 150), and a variant row of an unusable move (move 72 on the page) ships nothing.

## Update 2026-12-16: Brilliant Diamond and Shining Pearl encounters from Bulbapedia (ticket 127)

The third fill from the Bulbapedia source. Serebii's 75 BDSP route pages were held earlier, and Bulbapedia has the same tables in one template, `Template:Catch/entrybdsp`. The 88 pages that use it (Sinnoh routes, cities, caves, lakes, the Great Marsh and the Grand Underground biomes, listed by one `list=embeddedin` call) are read through the API under the same rules as the update of 2026-12-14: 5 second delay, generic client name, numbers and short join keys only, no prose in an extract.

**Trust and checks.** Bulbapedia is `community-compiled`, PKHeX's wild files (`encounter_bd`, `encounter_sp`) the higher tier. A row ships where its species is in the game's file and its levels lie inside the file's range for that species. A row PKHeX does not back is dropped and reported (`bdsp:left-out`), not shipped and not a conflict entry: the file's range spans every area and slot, so a disagreement says the row may be wrong and not which source is. The rate has no higher-tier check: PKHeX's wild files hold none, so every shipped rate is Bulbapedia's alone, and the report says so.

**Shape.** The rows are `Encounter` rows of the game's PokeAPI areas, joined through `tables/bdsp-encounter-areas.json`. They go in through `extraEncounters` of `buildEncounters`, beside the PokeAPI rows (none exist for these games), and count toward a game's rows in the coverage check. Both games become `partial` with `wildLevels` `own`, the state a game with encounter rows and a wild level index already has.

**Not shipped.** The Grand Underground pages (rates "Varies"), forms, gifts, trades, eggs, the Honey Tree, fossils and Backlot rows, rows with a rate that is no whole or half percent, and the pages with no area to put them in (ticket 147 narrowed these to Solaceon Ruins, the towns, Eterna Condominiums, the Oreburgh Mining Museum and the 18 Grand Underground biome caves). [limitations.md](../limitations.md#bdsp-encounter-rows) lists them.

**Great Marsh daily rows (ticket 145).** The 20 "Changing Pokémon" rows ship in the six Great Marsh areas at a rate of 10, with PokeAPI's `great-marsh-daily-slot-N-of-32` and story progress conditions. The page's "3/32" is the chance that the Pokémon is picked for an area, not an encounter rate, so it goes in the condition. [limitations.md](../limitations.md#bdsp-encounter-rows) lists what is not modelled.

**Honey Tree rows (ticket 146).** The Honey Tree page's two Generation VIII tables, the normal tree and the Munchlax tree, ship as `honey-tree` rows in the 21 tree areas, 30 rows each (15 per game), 630 in all. The Munchlax tree's rows carry the new condition `honey-tree-munchlax`; PokeAPI's `honey-tree-group-*` conditions are Generation IV's own split and are not used. "None" rows are left out. Four rows have a half percent, which ships as printed (ticket 154): with them each table adds up to 100, and rounding would not. [limitations.md](../limitations.md#bdsp-encounter-rows) lists what is not modelled.

**Floor and room places (ticket 147).** Snowpoint Temple and Oreburgh Mine ship by the page's `{{catch/div}}` floor label, Maniac Tunnel by its Unown-count label, Old Chateau in all nine rooms (method `Building` becomes `walk`) and Lake Verity in both Galactic-event areas, 158 rows in all. The table reads a label through a `div:<id>` key, checked before the section key. Solaceon Ruins stays unmapped: its room labels do not match PokeAPI's 18 floor and chamber areas. Ticket 147 requested Old Chateau, Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine and Maniac Tunnel a second time (same pace and client name), because the first read dropped the labels and the floor rows; the cache holds neither wikitext nor the labels.

**Requests.** 88 pages, one request each, 5 seconds apart, plus robots.txt. A build in a fresh worktree made 6 further requests (the Arceus and Z-A move pages, shadow moves, status condition, effort level and grit) because the worktree's cache copy held none of them; the same pace and client name applied, and no page was requested twice in that build. Ticket 145 then requested the Great Marsh page a second time (revision 4663909), because the first read dropped the `{{catch/div}}` labels the daily rows need; it was the only page requested twice until ticket 146 requested the Honey Tree page a second time (revision 4571069), for the same reason: the first read dropped the `{{catch/div}}` labels that tell the two trees apart. Both second requests used the same pace and client name.

## Update 2026-12-23: Shadow Pokémon rosters (ticket 128)

Bulbapedia's List of Shadow Pokémon is read for numbers and join keys and fills `Forme.shadowPokemon`. From the pinned PKHeX commit, `Encounters3Colo.cs` and `Encounters3XD.cs` are read for the species number, level, heart gauge and four move numbers of each Shadow entry, as a check. No code and no trainer name is kept.

## Update 2026-12-23: Legends: Z-A duration, frames and range (ticket 135)

The za-textport dump's `Raw/waza_param_array.json` (the move's shot table) holds every number column of the Bulbapedia move list: `EffectTime` (duration), `WazaRecastTime` (cooldown), `ChargeFrame` (wind-up), `AttackLoopFrame` (execution), `WazaRangeMin`, `WazaRangeMax` and `EffectiveRange`. A one-off read on 2026-12-23 (page revision 4682830, dump commit as pinned) matched all seven columns on all 340 base rows, 340 Plus Move rows and 105 Rogue rows. This ends the statement above that the dump has no cooldown column.

**Fields.** All five columns that were not yet data ship: `Move.duration`, `Move.windUpFrames`, `Move.executionFrames` and `Move.range` (`min`, `max`, `effective`), in the `legends-za` and `mega-dimension` overlays. `MoveVariant` carries the same four where the variant ships. Wind-up and execution are frames: the page groups the two columns under a `Frames` header (revision 4682830), and the dump names the wind-up `ChargeFrame` and the execution `AttackLoopFrame`. No source states a unit for duration or range, or what a range of 99 stands for. A zero ships as 0.

**Source.** The values come from the dump (tier `game-data`), not from the page, so the Bulbapedia extractor is unchanged. A move with no row holds `no-source`. The extract keeps the usable moves and their variants (number plus 1000 and 2000), and fails on a usable move with no row or on two rows that differ.

**Cooldown check.** The dump is a higher tier than Bulbapedia, so a base or variant cooldown now ships only where the page's cooldown also equals `WazaRecastTime`. No shipped value changes.

The shot table's other columns (`HitPer`, `HeightTolerance`, the spawn and animation fields) are not read.

## Update 2026-12-23: Legends: Z-A cooldowns from the za-textport dump (ticket 160)

`Move.cooldown` and `MoveVariant.cooldown` now come from `WazaRecastTime` of the dump's shot table (tier `game-data`). Bulbapedia's cooldown column is no longer read, which replaces the cooldown rules of the ticket 126, 134 and 135 updates above. A base move with no row holds `no-source`. A variant still ships only where the page's power agrees with the dump's, and now also needs a shot table row.

A one-off read on 2026-12-23 (page revision 4682830, dump commit as pinned) built both rules side by side: all 340 base cooldowns, 340 Plus Move and 104 Rogue values are the same, and the same 7 Rogue moves hold `no-source`. No shipped value changes.

## Update 2026-12-23: Legends: Arceus effect numbers come from per-move pages (ticket 141)

The ticket 121 update says the two sites' sentences give no stage count, fraction or chance. That holds for their list pages only. Bulbapedia's page for each move gives the chance, heal and recoil of each style as named parameters, and its `Stat modifier` page gives the size of a stat change. No new source is approved. A build ticket adds these pages to `BULBAPEDIA_PAGES` and fills the Standard values. Serebii's 153 per-move pages of ticket 114 are the check: a different number there, or a different status or stat name, leaves the field `no-source`, and a missing one does not. No Serebii page beyond those 153 is approved. No higher tier holds these numbers. Ticket 169 filled the values. Rules and evidence: [ticket 141](../../.plan/maps/all-generations/tickets/141-arceus-magnitudes-by-hand-or-new-source.md).

## Update 2026-12-23: the Legends: Arceus bag lists (ticket 157)

PKHeX's `ItemStorage8LA.cs`, at the pinned commit, is read for the item numbers of its `General`, `Recipe` and `Key` arrays. No code and no text of the file is kept. Its `Unreleased` array was read by hand: the one number it holds, Strange Ball, is left out of the join. `tables/pkhex-arceus-items.json` joins each number to a pkdex item, or records why it has none; the names were read against PKHeX's item names when the table was written (names only, nothing copied). A listed item reads `present` in `legends-arceus`. An unlisted one reads `unknown`, so the lists never make an item `absent`. The build fails when a number has no row or a row has no number.

## Update 2026-12-23: Colosseum's Shadow Rush (tickets 153 and 166)

Bulbapedia's Shadow Rush page is a build page, under the rule for gaps nothing else fills. It is read for Colosseum's power and the share of the user's maximum HP the move costs, and fills `history.colosseum` of Shadow Rush. The Shadow move page and Almar's Colosseum list must give the same power, and the Shadow move page must say the move hurts its user in Colosseum and not in XD, or the build fails. This overrules no higher tier: PokeAPI's one value, 55, is XD's. Smogon is not read by the build.

## Update 2026-12-23: Legends: Z-A catch rate and base friendship (ticket 161)

The za-textport dump's `Raw/personal_array.json` also gives `CatchRate` and `BaseFriendship`. They fill `Species.catchRate` and `Species.baseFriendship` in the `legends-za` and `mega-dimension` history, from the default forme's row, where they differ from the snapshot: 41 species for catch rate and 85 for friendship. Before this the two groups inherited the snapshot values. No conflict entry is recorded, because the snapshot is another game's value.

## Update 2026-12-23: Legends: Arceus drop material prices (tickets 140 and 159)

The page of each of the 26 drop materials of `tables/drop-materials.json` is a build page, under the rule for gaps nothing else fills. Only the two numbers of its one Legends: Arceus `ItemPrice` row are read, and they fill `price` in the `legends-arceus` history. No higher tier holds them. The build fails where a buy price is not 4 times the sell price.

## Update 2026-12-23: Legends: Arceus crit ratio of the moves with no `@pkmn` entry (ticket 171)

The 24 Legends: Arceus moves with no `@pkmn` entry in the group have no page among the 153 Serebii pages of ticket 114, and no other Serebii page is approved. Their `critRatio` is read from Bulbapedia's per-move page, which ticket 141 already added to the build, under the rule for gaps nothing else fills: the Standard value of the block's `Crit. stage` parameter, plus one. A stage other than 1 fails the build, and a page with no parameter gives no value. Power, accuracy and PP of these moves come from Serebii's attacks page and PKHeX's PP table, as for the other moves. No higher tier holds a Legends: Arceus crit stage. On the other 153 moves the parameter names the same 11 moves that Serebii's pages give a ratio of 2 (a one-off read on 2026-12-23, not repeated by the build).

## Update 2026-12-23: Legends: Arceus styles of the moves with no `@pkmn` entry (ticket 173)

The 24 Legends: Arceus moves with no `@pkmn` entry in the group ship `styles` from the same pages and under the same rule as the other moves (tickets 123 and 142). No source or rule is added. Bulbapedia's move list and `Action speed` page and Serebii's move mastery page already list all 24, and on the pinned extracts they agree on every one: 19 ship Agile and Strong values with the action time, and 5 status moves ship the action time alone.

## Update 2026-12-23: Legends: Arceus style chances, turns and HP costs (ticket 170)

Decided, not yet built. The per-move Bulbapedia pages of ticket 141 also give the Agile and Strong chances and shares, how many turns an effect lasts in each style, and the share of maximum HP four moves cost. `Move.styles` will carry the first two and `hpCut`, the field Shadow moves have, the third, in the `legends-arceus` history. No source is approved here. Serebii's 153 approved pages can veto a Strong value or the turns. No page read gives an Agile chance or share, so those rest on Bulbapedia alone. Rules and evidence: [ticket 170](../../.plan/maps/all-generations/tickets/170-arceus-style-effect-chances.md).

## Update 2026-12-23: Colosseum's Shadow moves (tickets 167 and 181)

One exception to the rule that a table never decides presence. `JSON/Colosseum/Original Moves.json` joins the files read from the pinned Pokemon-XD-Code commit, for join keys only (no name ships). A Shadow move with no row in a game's own complete move list, that file for Colosseum and the move table for XD, is absent in that game. A row still proves no presence, and the exception covers the Shadow moves of these two games alone. Bulbapedia's Shadow move page must give each game the same Shadow moves, or the build fails.

## Update 2026-12-23: Grand Underground species (ticket 177)

`encounter_bd_underground` and `encounter_sp_underground` are now read at the same pin, for the species they name and nothing else. Their levels and tables still have no stated meaning, and the extract keeps neither. This amends the 2026-12-09 update on wild files. The species are the check, both ways, on the `WildZone` rows of kind `grand-underground`, which come from Bulbapedia's 18 cave pages ([ticket 156](../../.plan/maps/all-generations/tickets/156-grand-underground-areas.md)). The files are no source of a shipped value.

## Update 2026-12-23: the Strong style's critical hit stage (ticket 185)

`Move.styles.critRatio` takes the Agile and Strong values of the `Crit. stage` parameter on Bulbapedia's per-move pages, plus one. The Strong style's base critical hit rate on Serebii's 153 approved pages (50%, stage 2) can veto the Strong value. It is read with the move effects, as a number only.

## Update 2026-12-27: new numbers from Serebii, Almar's Guides and pret

The user decided that these three sources stay although they have no licence, and that they may supply new data ([ticket 016](../../.plan/maps/restore-omitted-data/tickets/016-approved-no-licence-sources.md)). What already ships from them is kept.

- **Reach:** any page of the two sites and any pret repository, with no new approval for each. This ends the page and repository lists above as limits. Each page or repository read is still recorded in the manifest and in this ADR, after a check of `robots.txt` and the terms, or of the repository's licence files. If that check finds a rule against the reading, the page is not read and the user is asked.
- **Taken:** numbers and join keys only, as before. No text and no files.
- **Order for new data:** a source with a licence, or Bulbapedia, supplies the number when it has it. These three supply only what no such source has, and may otherwise serve as a check. Numbers that already ship keep their source.
- **Disagreement:** this is the one exception to the order. Where pret is read as a check and differs from the licensed source or Bulbapedia, pret's number ships, because it is the game's own, and `exceptions/history-conflicts.json` records the case ([Who wins](#who-wins)). Where Serebii or Almar's Guides differs, the licensed source's or Bulbapedia's number ships and the difference is reported for review.

Every other source with no licence, or that forbids copying, stays out. The risk stays the project's, as under [Licences](#licences).

## Update 2026-12-27: PKHeX's encounter tables, and prices for DLC games

Decided in auto mode for [ticket 012](../../.plan/maps/restore-omitted-data/tickets/012-places-encounters-prices.md).

- **PKHeX's static, gift and trade tables**, and its raid code (star levels, den places and pool totals), may be read out of the C# source for every game, as `MoveInfo8a.PP` and the Shadow Pokémon lists already are. This closes the point left open above. Only numbers, flags and enum values are taken. Trainer names, nicknames, trainer IDs and code are not, and nothing is read from a comment. The build fails on a field it does not know. Under the same limits the build may also read the raid, den, event outbreak, Pokéwalker and event distribution files, `encounter_fixed_paldea.pkl`, and the wild files of Generations 1 to 7, Let's Go, Sword and Shield, which only check encounters from other sources. This replaces their exclusion in the update of 2026-12-09.
- **A game's price covers its DLC.** Where Bulbapedia gives one price for a game, it is also the price in that game's DLC version groups, because the DLC adds to the same game and shops. A price from a DLC shop's own table goes first. This is a rule for reading the source, not a value copied from another game, and it applies to no other field.

## Update 2026-12-27: trainer tables

Decided in auto mode for [ticket 019](../../.plan/maps/restore-omitted-data/tickets/019-trainer-records.md).

- **za-textport's `Raw/trdata_array.json`** may be read for Z-A's trainer teams: numbers, flags and the game's own row IDs. The text files beside it, which hold the trainers' names, stay out.
- **pret's trainer tables** for Generations 1 to 4 may be read under the update on new numbers above: items used, AI flags, the double battle flag, IVs or DVs, held items, levels and moves. Names and dialogue in the same files are not taken. The repositories are pokered, pokeyellow, pokegold, pokecrystal, pokeruby, pokeemerald, pokefirered, pokediamond, pokeplatinum and pokeheartgold. The five not in the [Licences](#licences) table (pokeyellow, pokeruby, pokediamond, pokeplatinum, pokeheartgold) were checked on 2026-12-27: no licence file in the root of any, and licence files elsewhere cover build tools only. The build pins a commit of each and records it in the manifest. The pins are pokered `fb444ff`, pokeyellow `30b5c7d`, pokegold `d82abcc`, pokecrystal `cd787f9`, pokeruby `5784633`, pokeemerald `d2e25d2`, pokefirered `ce6406d`, pokediamond `b623abe`, pokeplatinum `e57ce1b` and pokeheartgold `8b64f1e`. IVs are converted for Generations 3 and 4 as `scale * 31 / 255`. Diamond and Pearl's AI field is not named in pokediamond, so no AI flags ship for them. za-textport is read at `0eb14d7`.
- **Trainer names and classes** are labels and come from Bulbapedia. A Z-A row gets a name only by joining a Bulbapedia team on species and levels. A pret row never supplies a team of its own: it joins a Bulbapedia team on game, class, species and levels, and adds values to it.

## Update 2026-12-27: battle facility tables

Decided in auto mode for [ticket 029](../../.plan/maps/restore-omitted-data/tickets/029-battle-facility-pool-shape.md).

- **pret's battle facility tables** for Generations 2 to 4 may be read under the update on new numbers above. A facility table lists the Pokémon sets a battle facility draws from, the trainers who draw from them, or its wild Pokémon.

| Repository and commit | Paths |
| --- | --- |
| pokecrystal `cd787f9` | `data/battle_tower/{parties,classes}.asm` |
| pokeruby `5784633` | `src/data/battle_tower/` |
| pokeemerald `d2e25d2` | `src/data/battle_frontier/` (its Trainer Hill file holds fixed teams, which the trainer table update covers), the wild Pokémon in `src/battle_pike.c`, the Battle Factory's IV table in `src/battle_factory.c`, and the high-tier mark in `include/constants/battle_frontier_mons.h` |
| pokediamond `b623abe` | `files/battle/b_tower/{btdpm,btdtr}` (binary) |
| pokeplatinum `458f659` | `res/trainers/frontier/`, `res/prebuilt/battle/b_pl_stage/pl_bsdpm.narc` (binary), and the lists that number species, moves, items and natures in `generated/`, which also name the numbers of the two repositories below and above |
| pokeheartgold `8b64f1e` | `files/a/2/0/{2,3,4}` (binary) |

- **Taken:** species, moves, items, natures, EV flags, IVs, DVs, stat experience, form numbers, levels, ability numbers, trainer and class numbers, which trainer draws from which sets, and Emerald's table of moves an apprentice may ask about. Code may be read to learn how the game turns a value into the real one, such as EV flags into EVs. No code is kept.
- **Not taken:** trainer names and speech. Names and classes come from Bulbapedia. pret's class number may only pick a class Bulbapedia already names, through a checked-in table.
- **Whole sets:** Bulbapedia goes first. Where it has no list, as for two of Emerald's Battle Tents, a pret table supplies the sets and the trainers by itself. This differs from the trainer table update, where a pret row must join a Bulbapedia team, because here nothing exists to join.
- **The EV rule's code**, read on 2026-12-31 and not fetched by the build: `CreateMonWithEVSpread` in pokeruby (`src/pokemon_1.c`) and pokeemerald (`src/pokemon.c`), pokediamond's `ov06_02244878`, pokeplatinum's `src/battle_tower_trainers.c` and pokeheartgold's `ov80_02229F6C`, at the commits above. Generation 3 stores 510 shared out in one byte, so one trained stat gets 254; Generation 4 caps it at 255.
- **Platinum's trainer files** are joined to Bulbapedia's trainers by the name in the file name, which ships from Bulbapedia only.


## Update 2026-12-27: PKHeX's donut Berry table

Decided in auto mode for [ticket 027](../../.plan/maps/restore-omitted-data/tickets/027-cooking-data-shape.md).

- **`DonutInfo.Berries`** in PKHeX's `DonutPocket9a.cs` may be read for numbers only: item numbers, flavors, level boost and calories. It checks Bulbapedia's donut values, which it matched on all 66 Berries on 2026-12-27. A difference is an error until `exceptions/history-conflicts.json` records it, and then PKHeX's number ships.
- **Not taken:** the `Flavors` hashes, the donut text files and all other code in the file. Its star thresholds are a rule written by hand, not a game table, so they do not win over Bulbapedia's.

## Update 2026-12-27: pret's cooking code and Serebii's Z-A pages

Read for [ticket 027](../../.plan/maps/restore-omitted-data/tickets/027-cooking-data-shape.md) under the update on new numbers from Serebii, Almar's Guides and pret. Numbers only.

| Repository and commit | Paths |
| --- | --- |
| pokeruby `5784633` | `src/berry_blender.c` |
| pokeemerald `d2e25d2` | `src/berry_blender.c`, `src/pokeblock.c` |
| pokeplatinum `458f659` | `src/poffin.c`, `src/applications/poffin_cooking/ov83_0223F7F4.c`, `res/field/maps/veilstone_store_b1f/scripts.s` |
| pokeheartgold `8b64f1e` | `asm/unk_02031B0C.s`, `src/field/scrcmd_pokemon_misc.c` |

From Serebii, `legendsz-a/anshasdonuts.shtml` (Flavor Power budgets and level chances) and `legendsz-a/canariplush.shtml` (plush effects, after Bulbapedia). Checked again on 2026-12-27: `robots.txt` disallows only `/hidden/ranch/` and `/crossword/`, and `/terms.shtml` still answers 404.

## Update 2026-12-27: pret's tower files and Battle Pyramid items

Decided in auto mode for [ticket 034](../../.plan/maps/restore-omitted-data/tickets/034-fixed-teams-shape.md), under the update on new numbers from Serebii, Almar's Guides and pret.

| Repository and commit | Paths |
| --- | --- |
| pokeemerald `d2e25d2` | `src/data/battle_frontier/trainer_hill.h`, the slot table in `src/trainer_hill.c`, and the item tables in `src/battle_pyramid.c` |
| pokefirered `ce6406d` | `src/trainer_tower_sets.c`, and the slot tables in `src/trainer_tower.c` |

- **Taken from the two tower files:** species, held items, moves, IVs, EVs, ability numbers and friendship, only for the Pokémon the slot tables pick.
- **Read but never shipped:** the personality value and trainer ID. The personality value gives the nature, which ships. Both check Bulbapedia's gender and shininess, and a difference fails the build until it is recorded.
- **Class numbers** are read, and may only pick a class Bulbapedia already names, through a checked-in table.
- **Not taken:** levels, which the game replaces with the player's highest, and names, nicknames and speech.
- **Join:** the trainer table update joins on levels, which these files cannot do. Here a pret team joins a Bulbapedia team on mode, floor, class and species, in any member order, and must match exactly one. Held items decide only where two teams on a floor still tie. Otherwise a held item that differs is a conflict: pret's ships and `exceptions/history-conflicts.json` records it. The join still never supplies a team of its own. A Bulbapedia row with no match ships without pret's values and is reported.
- **`battle_pyramid.c`** checks Bulbapedia's item and chance tables, and supplies what happens after round 20. No code is kept.

## Update 2026-12-28: Legends: Z-A base experience from PKHeX

za-textport holds only the parts of the value, so `baseExperience` in `legends-za` and `mega-dimension` is read from PKHeX's `personal_za`, numbers only. No other field of that table is read. The build fails when `ceil(base stat total x 0.2, 0.35 or 0.5 by evolution stage) + BaseEXPAddend` from the dump differs.

## Update 2026-12-28: game descriptions from Bulbapedia

Implements [ADR 0008](./0008-game-text-ships-for-moves-abilities-items.md). The rule above that no game text is taken still holds for the game data sources. Bulbapedia is not one of them.

- **Taken:** the copy of a game's description on a move, ability or item page, only for the version groups PokeAPI has no text for. The pages are listed in `tables/description-pages.json`.
- **Not taken:** Bulbapedia's own writing.
- **Access:** its API only, one request every 5 seconds.

## Update 2026-12-28: simulator values from `@pkmn`

`@pkmn` is not a raw game data source, and this adds no new source. The simulator fields of moves, types, species and items are read from the pinned `@pkmn` packages: `@pkmn/dex` and `@pkmn/mods` for the entries, and `@pkmn/sim` for the length of a weather or field effect and for a type's immunities. Which fields ship is decided in [ticket 010 of the decision map](../../.plan/maps/restore-omitted-data/tickets/010-simulator-fields.md).

## Update 2026-12-29: move battle values

No new source. Bulbapedia's page of single moves gives the values the move tables of Legends: Z-A, Legends: Arceus and Japanese Generation 1 lack. The few values from single pages are constants with the revision they were read at (`scripts/history/pageFacts.ts`, `zaPageFacts.ts`). PokeAPI's `abilitychange` rows for Emerald and Platinum give older `effect` texts. Which values ship is decided in [ticket 013 of the decision map](../../.plan/maps/restore-omitted-data/tickets/013-battle-values-rules.md).

## Added items

`tables/added-items.json` holds item names and Canari Plush effect numbers read from Bulbapedia, and Canari Bread's healing from za-textport's `WorkRecvPower`. PKHeX's Legends: Arceus numbers and za-textport's item numbers are the join keys.

The Legends: Arceus items also take their game text (see the 2026-12-28 update) and, from the same pages, the two numbers of the Legends: Arceus `ItemPrice` row, as the drop materials do. Where a buy price rises with the number held (the three charms), only the sell price is read. The recipes have no page; Craftworks' shop table gives the price of those it sells.

## Update 2026-12-29: species, item and nature facts

No new source. Habitats, gender differences, nature traits and the filled Fling powers come from PokeAPI. Events, encounters, forme flags and item boosts come from the pinned `@pkmn` packages. Which fields ship is decided in [ticket 009 of the decision map](../../.plan/maps/restore-omitted-data/tickets/009-species-item-fields.md).

## Update 2026-12-29: alpha and Pokéwalker moves from PKHeX

Both are numbers and ids from files this decision already allows.

- **Alpha moves:** `AlphaMove` and the presence flag of `personal_za`, for the `alpha` learn method. The za-textport forme map places the rows, and `tables/za-alpha-rows.json` places the rest or says why one has no forme.
- **Pokéwalker moves:** the species and four move numbers of each slot of `PKHeX.Core/Resources/legality/wild/Gen4/encounter_walker4.pkl`, for the `pokewalker` learn method.

This replaces "no other field of that table is read" in the update on Legends: Z-A base experience.

## Update 2026-12-30: spawn tables and Pokéwalker courses

What ships is decided in [ticket 012 of the decision map](../../.plan/maps/restore-omitted-data/tickets/012-places-encounters-prices.md). Numbers and join keys only.

- **Bulbapedia**, through the API: the pages that use `Template:Catch/entry9` (Paldea, Kitakami, Terarium), `entryla` (Hisui) and `entryza` (Z-A wild zones), the fixed encounter table of the "Great Crater of Paldea" page, and the unlock list of the "Pokéwalker" page. The cave pages also give the Grand Underground's level table and the objectives that add spawns.
- **PKHeX:** the Paldea fixed spawn file (species, form, level, location numbers), and the level and gender bytes of the Pokéwalker slots. This replaces "species and four move numbers" below.

## Update 2026-12-30: one-time Pokémon and event gifts

What ships is decided in [ticket 012 of the decision map](../../.plan/maps/restore-omitted-data/tickets/012-places-encounters-prices.md). PKHeX is read at commit `cd20cbed02fb817663cd52ee711418a5d4563a4c`, numbers, flags and enum values only, under the limits of the 2026-12-27 update on its encounter tables.

- **PKHeX encounter lists:** the static, gift, egg and trade lists of `PKHeX.Core/Legality/Encounters/Data/Gen1` to `Gen9` (`Encounters*.cs`), and the hidden-ability slots of `personal_b2w2`. The Shadow lists also give their location number. The Pokémon GO lists are not read.
- **PKHeX event data:** the gift card files of `mgdb/`, `encounter_pcny.pkl` and the Generation 3 event tables in C#. Names, messages, trainer names and IDs are not taken.
- **The location join table.** `tables/pkhex-locations.json` was written once from the English location text files of `PKHeX.Core/Resources/text/locations` and PokeAPI's location names. It holds location numbers and pkdex location ids only, and the build reads no name from PKHeX.
- **Bulbapedia**, through the API: "Roster Ranch" (revision 4652526), "List of event distributions in Pokémon Champions" (4695092), "List of game-based distributions in Pokémon Champions" (4690929) and "In-game trade" (4675589). Numbers and join keys only.
- **Serebii:** the one page `/pokemonchampions/giftpokemon.shtml`, for the Champions gifts Bulbapedia lacks, after its robots.txt. Its differences from Bulbapedia are reported, and Bulbapedia's value ships.

## Update 2026-12-30: PokeAPI's Conquest CSV files

The PokeAPI GraphQL API has no Pokémon Conquest tables, so the build reads the `conquest_*.csv` files of `PokeAPI/pokeapi` (BSD-3-Clause, checked at the pin) and the ID columns of the tables they join through. Unlike the game-table sources above, this one is a curated database, and its prose and names ship as PokeAPI holds them.

## Update 2026-12-30: CAP and special entries

This adds no new source. `data/cap/` and `data/special/` are read from the pinned `@pkmn/dex` and `@pkmn/sim` packages. `versionGroups` of special entries comes from `tables/special-version-groups.json`.

## Update 2026-12-30: Showdown's own files for tiers, formats and ratings

`smogon/pokemon-showdown` (MIT) is read directly for tiers, formats, format rules and ability ratings, which change too often to wait for an `@pkmn` release. This is simulator opinion, not raw game data: it is kept apart from game records ([ADR 0009](./0009-simulator-data-stays-apart.md)). Its TypeScript files are parsed and never run. Each build reads one commit, which the source manifest records. Which values ship is decided in [ticket 010 of the decision map](../../.plan/maps/restore-omitted-data/tickets/010-simulator-fields.md).

The same commit's `data/random-battles/` JSON files are read for the random-battle sets, in the shapes of [ticket 024 of the decision map](../../.plan/maps/restore-omitted-data/tickets/024-random-battle-shape.md). The one hand mapping of a name is in `crosswalk/crosswalk.json`.

## Update 2026-12-30: status condition rules

`status-conditions.json`, `Move.cures` and `Forme.revertsOn` are read by hand into `scripts/build/statusRules.ts` and `scripts/build/statusMoves.ts`, from Bulbapedia's pages at the revisions those files list and from pret's `pokered` and `pokecrystal` at the pinned commits. Numbers and join keys only. This replaces the build's reading of the Status condition page.

## Update 2026-12-30: older names and bag pockets from Bulbapedia

No new source. `name` and `pocket` history come from Bulbapedia's move, ability and item pages: the dated spellings in a page's first sentence, and the bag rows of an item's infobox. No wiki prose is taken. The pages are listed in `tables/entity-pages.json`, chosen by a one-time scan: every item page, for its pockets, and the move and ability pages that give an older name. They are read through the API, one request every 5 seconds. Which values ship is decided in [ticket 013 of the decision map](../../.plan/maps/restore-omitted-data/tickets/013-battle-values-rules.md).

## Update 2026-12-30: stat and battle rules

`stat-rules.json`, `battle-rules.json`, the Plus Move effects of 13 moves and Curse's cost are read by hand into `scripts/build/statRules.ts`, `scripts/build/battleRules.ts`, `scripts/history/zaPageFacts.ts` and `scripts/build/moves.ts`, from Bulbapedia's pages at the revisions those files list, from PKHeX's stat code and from pret (`pokered`, `pokecrystal`, `pokeemerald` and `pokeplatinum` at the pinned commits, `pokeheartgold` at `8b64f1e27998b3fd16611f1b8a2c31e0fc5796fa`, read once and not fetched by the build). Numbers and join keys only.

## Update 2026-12-30: raids and event outbreaks

What ships is decided in [ticket 012 of the decision map](../../.plan/maps/restore-omitted-data/tickets/012-places-encounters-prices.md). No new source. PKHeX is read at commit `cd20cbed02fb817663cd52ee711418a5d4563a4c`, numbers, flags and enum values only, under the limits of the 2026-12-27 update on its encounter tables.

- **Files:** the den, event den and Max Lair files of `PKHeX.Core/Resources/legality/wild/Gen8`, and the Tera raid, event raid and event outbreak files of `Gen9`.
- **Code:** the den places and Crystal dens of `Encounters8Nest.cs`, the level caps of `EncounterStatic8N.cs`, the Dynamax Level and perfect IV count of `EncounterStatic8U.cs`, the pool totals of `EncounterTera9.cs`, and the member names of `RibbonIndex.cs`, from which a `ribbon` ID is made.

## Update 2026-12-30: cooking data

[Ticket 027 of the decision map](../../.plan/maps/restore-omitted-data/tickets/027-cooking-data-shape.md) decides what ships. Numbers, names and the games' descriptions come from Bulbapedia's Sandwich, Sandwich recipe, Ingredient, Curry, Donut and butter pages. Serebii's `scarletviolet/sandwich.shtml` and `swordshield/currydex.shtml` are read to check descriptions, and `legendsz-a/anshasdonuts.shtml` for the donut power budgets. PKHeX's `DonutInfo.Berries` (`DonutPocket9a.cs` at `cd20cbe`) is read for numbers only, as a check.

Numbers for Poffins, Pokéblocks, Poké Puffs, Aprijuice and Poké Beans come from Bulbapedia's Poffin, Pokéblock, Poké Puff, Apriblender, Poké Bean, Pokémon Refresh and Poké Pelago pages. Serebii's Curry Dex page also gives the curry base experience. pret's number ships for the gold Pokéblock (`pokeemerald` `berry_blender.c` at `d2e25d2`, `pokeruby` at `5784633`), Platinum's Poffin smoothness floor and foul rule (`pokeplatinum` at `458f659`), the price of its shop Poffins (`veilstone_store_b1f/scripts.s`) and the Aprijuice stand (`pokeheartgold` `asm/unk_02031B0C.s` at `8b64f1e`). These are read once and not fetched by the build.

## Update 2026-12-30: PokeAPI's encounter holes

The wild tables of X, Y, Omega Ruby, Alpha Sapphire, Sun, Moon, Ultra Sun and Ultra Moon are read from Bulbapedia's location pages (the pages that use `Template:Catch/entry6`, `entryoras`, `entry7` and `entryusum`), under the 2026-12-14 rules: numbers, the method cell and the kind of label above a row. PKHeX's Generation 6 and 7 wild files (`encounter_{x,y,or,as,sn,mn,us,um}`, same pin, numbers only) are read by location number, only as the check. PokeAPI's row stays wherever it has one, and the build reports what the page lists otherwise.

## Update 2026-12-30: restaurant, café and stall food

[Ticket 037 of the decision map](../../.plan/maps/restore-omitted-data/tickets/037-meals-stalls-shape.md) decides what ships. Numbers, names and the games' descriptions come from Bulbapedia's pages of the Paldea and Kitakami eateries, the Blueberry Academy Cafeteria, the Legends: Z-A cafés, the Lumiose restaurants, the Juice Shoppe, Malasada and the Pokémon Center Café, and eight item pages. Serebii's `scarletviolet/restaurantmeals.shtml` and `legendsz-a/cafes.shtml` are read to check descriptions, Meal Powers and café prices, and give the levels of Meal Powers that Bulbapedia leaves out.

## Update 2026-12-31: Battle Café, Battle Buffet and Food Court rewards

[Ticket 039 of the decision map](../../.plan/maps/restore-omitted-data/tickets/039-cafe-buffet-rewards-shape.md) decides what ships. Items, dishes, covers, score tiers and prizes come from Bulbapedia's Battle Café, Battle Buffet and Mauville Food Court pages. Serebii's `sunmoon/battlebuffet.shtml`, `omegarubyalphasapphire/foodcourt.shtml` and the Motostoke, Hammerlocke and Wyndon pages under `pokearth/galar/` are read only to check them.

## Update 2026-12-30: trainer battles

[Ticket 019 of the decision map](../../.plan/maps/restore-omitted-data/tickets/019-trainer-records.md) decides what ships. The trainer tables and team blocks of the Bulbapedia pages listed in `tables/trainer-pages.json` give class and character names, numbers and join keys, through the MediaWiki API. No page text is kept.

## Update 2026-12-30: shops and items on the ground

Shop tables and item lists are read from the Bulbapedia pages in `tables/place-pages.json`, names, numbers and join keys only. Row descriptions are read to tell a ground item from a gift and whether it is hidden, and are not kept. za-textport's `PriceColorfulScrew` is read, and is the stock of the Colorful Screw exchange where no page lists it.

The item price tables of pokered, pokegold, pokecrystal, pokeemerald and pokefirered are read as a check, and pret's number ships where it differs from a shop table's. They price only the items a shop sells, so they fill nothing by themselves (see the [ticket 110](../../.plan/maps/all-generations/tickets/110-pret-item-prices.md) reasons above).

## Update 2026-12-31: Poké Pelago and Pokémon Refresh

[Ticket 032 of the decision map](../../.plan/maps/restore-omitted-data/tickets/032-pelago-refresh-shape.md) decides what ships. Numbers, names and game text come from Bulbapedia's Poké Pelago, Petting, Pokémon Refresh, Affection and Friendship pages. Serebii's `sunmoon/pokepelago.shtml` is read to check the Isle Aphun path texts and Isle Avue lines, and its Ultra page gives the levels of the Ultra games' visitors.

## Update 2026-12-31: Pokémon-Amie

[Ticket 036 of the decision map](../../.plan/maps/restore-omitted-data/tickets/036-amie-shape.md) decides what ships. Numbers, names and rating titles come from Bulbapedia's Pokémon-Amie, List of Pokémon-Amie Décor items, Berry Picker, Head It, Tile Puzzle and Poké Puff pages. Serebii's `xy/pokemonamiedecorations.shtml` is read to check the Décor names, and none of its text ships. A name it spells another way keeps Bulbapedia's spelling and is listed in the build report. No second source has the rating titles, which are the games' own text, and none has the Poké Puff rewards of unlimited Tile Puzzle.

## Update 2027-01-01: Pokéathlon stats from the CSV files

The GraphQL API does not have the Pokéathlon stats of each form, so the build reads `pokeathlon_stats.csv` and `pokemon_form_pokeathlon_stats.csv` from the same pinned commit of `PokeAPI/pokeapi`.
