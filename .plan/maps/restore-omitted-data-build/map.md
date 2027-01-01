# Restore omitted data: build

## Destination

pkdex ships everything the [Restore omitted data](../restore-omitted-data/map.md) map decided, with its tests and docs, ready for the owner to release.

## Notes

- This map does the work itself. That overrides "plan, don't do".
- A build ticket implements the decisions it names and does not reopen them. If one looks wrong, stop and tell the user.
- Known bugs: the 88 Z-A base experience values ([ticket 001](./tickets/001-za-base-experience.md)) are in the current build. The Kee and Maranga growth unit was in an unbuilt shape and is in no shipped file; [ticket 005](./tickets/005-contests-berries.md) tests it.
- Every ticket, for the data it adds: "Adding a field" in `CONTRIBUTING.md`, the schema page, `CHANGELOG.md`, its lines in `NOTICE`, `LICENSE-DATA` and `docs/limitations.md`, and its source in ADR 0005.
- A new lookup follows [Package size and loading](../restore-omitted-data/tickets/014-package-size.md): read on first call, on `dex.at` only where records name games, and no ordinary call reads it.
- Serebii, Almar's Guides and pret supply numbers and join keys only, never text, after licensed sources and Bulbapedia; pret's number ships where it contradicts them ([ticket 016](../restore-omitted-data/tickets/016-approved-no-licence-sources.md)).
- A missing value is a marker or a listed gap. No estimates. Official game text may ship; wiki prose may not.
- Bulbapedia: its API only, one request every 5 seconds.
- Over a size limit, follow ticket 014's order. No ticket drops data or raises a limit by itself.
- Publishing anything, a prerelease included, needs the owner's OK.
- One release, after all tickets (owner, 2026-12-28). The weekly job releases from `main`, so build work stays off `main` until it is complete.
- One `NOTICE` and one `docs/limitations.md`, each with new sections (owner, 2026-12-28).
- Lookup names are those of ticket 014, plus `dex.eateries` for `data/eateries/`. The owner saw and kept them on 2026-12-28.
- Skills: `tdd` where it fits, `domain-modeling` when a term changes.

## Decisions so far

- [Fix the 88 wrong Z-A base experience values](./tickets/001-za-base-experience.md): both Z-A groups read base experience from PKHeX `personal_za`, with 88 corrected and 49 filled, and the build fails on a mismatch with the za-textport parts.
- [Loading rules and size limits for new data](./tickets/002-loading-and-limits.md): the new size limits are enforced, and `splitParts` (build) and `splitFolder` (read on first call) are the shared helpers for folders over 1 MB.
- [Ship game descriptions for moves, abilities and items](./tickets/003-descriptions.md): moves, abilities and items ship `flavorText`; unreadable Bulbapedia pages stay listed as gaps, and `manifests/` still need a fresh-source build before release.
- [Add the missing Arceus and Z-A items](./tickets/007-missing-items.md): 135 Arceus and 42 Z-A items ship from `tables/added-items.json`; the Arceus Snowball is its own item, Z-A presence reads unknown, and `manifests/` still need a fresh-source build.
- [Add simulator values to moves, types, species and items](./tickets/009-simulator-values.md): every ordinary field in ticket 010's two tables ships; a move's effect length falls back to `@pkmn/sim` where `@pkmn/dex` drops it.
- [Add the new species, forme, item and nature facts](./tickets/004-species-item-fields.md): the facts ship; `hiddenAbilityMaleOnly` is Generation 5 only; appearances and Pokéathlon stats are in ticket 036.
- [Add Dream World, Pokéwalker and Alpha learn methods](./tickets/008-learn-methods.md): `dream-world`, `pokewalker` and `alpha` ship; Battle Bond Greninja and Ash-Greninja have no alpha row, which the docs list.
- [Add the missing move battle values](./tickets/013-move-battle-values.md): the values ship or are listed as gaps; Z-A effects come from each move's page, and old `effect` text exists only for abilities.
- [Ship contest values and berry values by game](./tickets/005-contests-berries.md): contest values ship as four blocks per move and berry values as rows naming their games; the build checks Generation 3 and 4 values against pret.
- [Ship Pokémon Conquest data](./tickets/006-conquest.md): Conquest ships apart from all other data, read from PokeAPI's CSV files at a pinned commit.
- [Ship CAP, Pokéstar and MissingNo. apart from ordinary data](./tickets/010-cap-special.md): `dex.cap` and `dex.special` ship apart, CAP learnsets take a `versionGroup`, and `dex.cap.tiers` waits for ticket 011. CAP and Conquest both have a `mountaineer` ability, told apart by lookup.
- [Ship tiers, formats and ability ratings, read weekly](./tickets/011-competitive-files.md): `dex.competitive` and `dex.cap.tiers()` ship Showdown's data from one parsed commit that `release check` watches; `hasCodeRules` marks 51 formats, not 48.
- [Ship status conditions as data](./tickets/015-status-rules.md): `dex.statusConditions` holds 14 statuses with `no-source` markers for unstated values; `Move.cures` and `Forme.revertsOn` ship, and `manifests/` still need a fresh-source build.
- [Add presence states, old names and bag pockets](./tickets/014-creature-presence-values.md): the new presence values, older names through `aliases.json`, bag pocket by generation and National Pokédex groups ship; 89 Champions abilities read `absent`.
- [Ship random-battle sets](./tickets/012-random-battles.md): `dex.competitive.randomBattles` and `dex.cap.randomBattles` ship 28 files from the same Showdown commit as the tiers; Draft Factory is an index and parts of 250.
- [Ship stat formulas and battle constants](./tickets/016-stat-battle-rules.md): `dex.statRules` and `dex.battleRules` ship the numbers by version group, 13 moves gain Plus Move effects, Curse gains its Ghost HP cost, and `manifests/` still need a fresh-source build.
- [Ship one-time Pokémon and event gifts](./tickets/017-one-time-pokemon.md): `dex.encounters.special`, Shadow `places` and event gifts ship; Sword and Shield weather rows ship only with fixed IVs or moves, and `manifests/` still need a fresh-source build.
- [Ship raids and event outbreaks](./tickets/020-raids-outbreaks.md): `dex.encounters.raids` and `.outbreaks` ship from PKHeX; move numbers 356 to 373 no longer read as XD Shadow moves, which removes 51 duplicate gift events; `manifests/` still need a fresh-source build.
- [Ship Paldea, Hisui and Z-A spawns and the Pokéwalker](./tickets/018-wild-places.md): spawn rows for Paldea, Hisui and Z-A, the Pokéwalker courses, `dex.locations.undergroundLevels()` and seven own locations ship; PKHeX's Tera battles are `tera` rows, and `manifests/` still need a fresh-source build.
- [Ship cooking data](./tickets/026-cooking.md): eight food files ship through `dex.cooking` with pret's gold Pokéblock and Poffin smoothness numbers; text without a second source is left out, and `manifests/` still need a fresh-source build.
- [Fill encounter holes in older games](./tickets/019-encounter-holes.md): PokeAPI's holes are filled for Omega Ruby, Alpha Sapphire and Generation 7 (X and Y get no rows), Solaceon Ruins, the Backlot and the Brilliant Diamond and Shining Pearl looks ship, and `manifests/` still need a fresh-source build.
- [Ship restaurant, café and stall food](./tickets/027-eateries.md): five files ship through `dex.eateries`; Bulbapedia wins over Serebii, with differences recorded; nine dish texts are left out, and `manifests/` still need a fresh-source build.
- [Ship trainer battles from Bulbapedia](./tickets/022-trainers-bulbapedia.md): `dex.trainers` ships battles for 24 version groups with every team by difficulty, rematch or starter; the build fails on an unknown note, an unrecorded conflict, an unnumbered battle or two teams for one fight, and `manifests/` still need a fresh-source build.
- [Ship shops, prices and items on the ground](./tickets/021-shops-prices-pickups.md): `dex.shops` and `dex.items.pickups` ship 650 shops and 16,533 pickup rows, pret's price wins over a shop table, the package packs to 11.3 MB, and `manifests/` still need a fresh-source build.
- [Ship battle facility pools](./tickets/024-facility-pools.md): `dex.battleFacilities` ships 15 files from Bulbapedia, checked against pret; one-stat EVs are 254 in Ruby and Emerald, Battle Factory IVs ship, and `manifests/` still need a fresh-source build.
- [Fill trainer teams from pret and za-textport](./tickets/023-trainers-datamine.md): `dex.trainers` holds pret's Generation 1 to 4 values and the Legends: Z-A teams; 1,176 pret rows match no single team and add nothing, and `manifests/` still need a fresh-source build.
- [Ship Battle Café, Buffet and Food Court rewards](./tickets/028-facility-rewards.md): `battle-cafe`, `battle-buffet` and `mauville-food-court` ship through `dex.eateries`; nine buffet dish names are markers and thirteen lines are left out for want of a second source, and `manifests/` still need a fresh-source build.
- [Ship Poké Pelago and Pokémon Refresh data](./tickets/029-pelago-refresh.md): the data ships; PokeAPI's 254 rounded Pelago rows take Bulbapedia's exact rates (owner's choice), no affection battle line ships because none has a second source, and `manifests/` still need a fresh-source build.
- [Ship fixed facility teams and Pyramid items](./tickets/025-fixed-teams.md): Leon's rosters, rental teams and Pyramid items ship in the pool files, World Tournament and Japanese tower rows ship as trainer battles with `edition`, and 25 battles the build had dropped now ship.
- [Read the description pages the parser cannot read](./tickets/033-description-page-gaps.md): Ampharosite, Raichunite X and Y, Scolipite, Scraftinite, Dragon Cheer and Leaf Letter are now read; Solid Rock already was; their text and `manifests/` still need a fresh-source build.
- [Add descriptions and prices for the added Legends: Arceus items](./tickets/035-arceus-item-descriptions.md): 90 items gain `flavorText`, 44 take prices from their pages and 18 recipes from Craftworks' shop table; the rest are listed in `docs/limitations.md`, the charms ship a sell price only, and ticket 034's build rewrites the hand-updated `tables/flavor-text-gaps.json`.
- [Ship Pokémon-Amie data](./tickets/030-amie.md): `dex.amie` ships `pokemon-amie` and reads the shared petting and message files, `poke-puffs.json` lists the 26 puff IDs, 15 Décor names and all 24 rating titles have no second source, and `manifests/` still need a fresh-source build.
- [Fix the golden records a real build fails on](./tickets/038-real-build-golden-records.md): all six were stale; the records and the trimmed test sources were refreshed, and a full build now passes them.
- [Add the new appearances and Pokéathlon stats](./tickets/036-appearances-pokeathlon.md): appearances, Pokéathlon stats (formes of Generations 1 to 4) and `switchableAppearances` ship; Xerneas's own sprites show Active Mode; the seven Minior (Meteor) looks are all named `Meteor Form`.
- [Add contests and farm harvests to the View type](./tickets/039-view-type-gaps.md): `View` now names `farmHarvests` and `contests`, which views already answered; only the type and API report changed.
- [Fix the two release tests a real build would fail](./tickets/040-release-test-gaps.md): the pack check lists `battle-facilities`, `shops` and `special`, and an appearance no longer claims a picture its forme took from the `pokemon` row (Xerneas Neutral failed the real build).
- [Place the spawn rows PokeAPI has no location for](./tickets/041-unplaced-spawn-locations.md): Colonnade Hollow, Crevasse Passage and Secret Hollow ship as pkdex's own locations with no areas, which makes ten; the 19 page rows become 33 shipped rows, and [ticket 046](./tickets/046-own-spawn-locations.md) builds it.
- [Refetch the cached sprite list before release](./tickets/037-sprite-list-cache.md): the refetched list has the `home` sprites and a normal build and full test run pass; the committed manifest keeps the old sprite commit until ticket 034 rebuilds it.
- [Check missing-value markers inside stat and battle rules](./tickets/043-rule-marker-check.md): the check now reads the lists in `stat-rules.json` and `battle-rules.json`; the markers written today all pass, so no data or type changed.
- [Ship the three own locations for unplaced spawn rows](./tickets/046-own-spawn-locations.md): all three places ship as pkdex's own, ten in all; a build from the cache ships all 33 rows, an unplaced page now always fails the build, and `manifests/` still need a fresh-source build.
- [Ship Hyper Berry donut values](./tickets/042-hyper-berry-donuts.md): the 33 Hyper Berries already ship `berry.donut`; a golden record now checks it.
- [Make `fixtures:trim` keep the committed test sources small](./tickets/045-trim-fixtures.md): `fixtures:trim` cuts the catch, place and trainer pages the tests don't read and keeps the committed `retrieved` dates; a whole run adds about 2 KB, checked on a pieced-together cache.
- [Say which edition e-Reader card trainers and other lists outside a facility table belong to](./tickets/044-list-editions.md): a card or download takes the edition it was released for, from `tables/trainer-editions.json`; 545 battles and 12 teams gain `japan` and 3 battles `international`, a team can have its own `edition`, and `manifests/` still need a fresh-source build.
- [Number the reordered Miror B. Peon Trudly team](./tickets/047-miror-trudly-number.md): Trudly's rematch team was reordered on Bulbapedia, so its table entry follows and the battle keeps number 1 and its ID; `manifests/` still need a fresh-source build.
- [Say which trainer battles need an e-Reader card](./tickets/048-e-reader-card-battles.md): `condition.eReader` marks the 594 battles that need their own card; the 4 replacement Trainer Hill trainers keep `eReaderCards`, now described as an exact number, `list()` rows are not marked, and `manifests/` still need a fresh-source build.
- [Finish NOTICE, LICENSE-DATA, limitations and README](./tickets/031-release-docs.md): `NOTICE` is grouped by source and checked by a test; the package is 12.2 MB to download (over the 12 MB warning, under the 15 MB failure line), 116 MB installed and about 22 s to install from a local tarball; nothing was cut.
- [Rebuild from fresh sources and commit the manifests](./tickets/034-fresh-source-manifests.md): `manifests/` now come from a fresh-source build with no pin moved back; 33 Hyper Berries and `berserk-gene` are listed as having no description.

## Not yet specified

## Out of scope

- Everything the decision map lists as out of scope.
