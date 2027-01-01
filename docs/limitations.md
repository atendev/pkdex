# Limitations

What pkdex does not cover, and the known gaps in what it does. The tables marked generated are rebuilt from the checked-in exception and coverage lists at each release. `main` between releases shows the last release's figures.

## Scope

- **A Gen 9 snapshot, with history.** Top-level values describe the current games. Per-version-group differences sit in each record's `history`; see [Overlays and missing values](./schema/overlay.md). Where no source gives a group its own value, the value is inferred from the group's generation; see [Side-game inferred fields](#side-game-inferred-fields).
- **English only.** Display names are English. No other language ships.
- **Names, genus and sprites.** Nintendo and The Pokémon Company names, the genus and sprite URLs ship by tolerance, see [NOTICE](../NOTICE). Sprites are not included: pkdex gives URLs that point at upstream hosts.
- **Game text has gaps.** A species' `flavorText` holds the Pokédex entries PokeAPI has in English, and PokeAPI has none for some games. For moves, abilities and items see [Description gaps](#description-gaps). It is the games' own text, see [NOTICE](../NOTICE).
- **Event references.** An event reference holds only within one `dataVersion`. Do not store one across versions.
- **Runtimes.** Node 22.12 and later is supported. Other runtimes are best effort.
- **Data no source supplies.** The [final gap report](../.plan/maps/all-generations/assets/final-gap-report.md) lists the missing values of species, formes, moves, abilities and items by game. The sections below cover the gaps of everything else.

## Release cadence

- PokeAPI's GraphQL can trail its REST API. A release may skip a week while the two catch up.

## Alcremie

Alcremie's appearances are its nine creams. Its 54 non-Strawberry sweet looks ship no sprites and no `sourceIds`. Read them from Milcery's `heldItem` conditions.

## Encounter coverage

PokeAPI does not cover every game completely. A game's encounter block carries a `coverage` status: `present`, `partial`, `species-and-levels`, `species-and-levels-shared` or `none`. Read it before you treat an empty list as "not found here". Each `partial` gap cites the PokeAPI issue that tracks it, and `none` reads "zero rows in PokeAPI". The two `species-and-levels` states have no encounter rows and a `wildLevels` list from PKHeX instead (see [PKHeX wild level data](#pkhex-wild-level-data)). A game that has both encounter rows and wild level rows is `present` or `partial`, which describes its encounter rows, and its `encounterCoverage.wildLevels` (`own` or `shared`) says that the `wildLevels` list is there too. Brilliant Diamond and Shining Pearl do. Scarlet, Violet and the two DLC packs have no encounter rows: PokeAPI has no location areas for Paldea, and Serebii's area pages give species with no level range, rate or method, so no full encounter rows were added (ticket 112). They have place rows instead (`encounterCoverage.wildPlaces`, see [Wild place rows](#wild-place-rows)), which are not encounters and do not change the coverage status.

<!-- generated:begin encounter-coverage -->
Gaps that affect every game:

- PokeAPI has no in-game trade rows for X, Y, Omega Ruby and Alpha Sapphire, or for games after Sword and Shield. Every one-time trade is in the special encounter rows of `dex.encounters.special`. ([PokeAPI/pokeapi#1451](https://github.com/PokeAPI/pokeapi/issues/1451))
- PokeAPI's encounter rows hold only some gifts and static encounters, and none for games after Sword and Shield. The full list of one-time Pokemon is in the special encounter rows, which overlap the encounter rows, so do not add them up. ([PokeAPI/pokeapi#695](https://github.com/PokeAPI/pokeapi/issues/695))

| Version | Coverage | Notes |
|---|---|---|
| `alpha-sapphire` | `partial` | Rows for areas and spots PokeAPI has none for are added from Bulbapedia, checked against the game's wild file by location. The Mirage spots, DexNav hidden Pokemon and places split into areas the page does not name are still missing. (Bulbapedia location pages (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>PokeAPI lists 526 rows against 1.5k to 4k for neighbouring games, and the backfill is still under way upstream. Upstream pull request #1542 adds the surfing and fishing encounters. ([PokeAPI/pokeapi#1542](https://github.com/PokeAPI/pokeapi/issues/1542))<br>Upstream pull request #1732 adds the Routes 101 to 110 encounters (2026-11-20). Other areas may still be missing. ([PokeAPI/pokeapi#1732](https://github.com/PokeAPI/pokeapi/issues/1732)) |
| `black` | `present` | - |
| `black-2` | `present` | - |
| `blue` | `present` | - |
| `blue-japan` | `present` | - |
| `brilliant-diamond` | `partial` with `wildLevels` `own` with `wildPlaces` | Place rows, not encounters: wildPlaces lists the Solaceon Ruins rows of Bulbapedia's page, with the room as spot and the page's percent as rate, because the rooms join to no PokeAPI area. (Bulbapedia Solaceon Ruins (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>Encounter rows are the walking, cave, surf, fishing, Poké Radar and swarm tables of the Sinnoh route, cave and city pages and the Honey Tree page on Bulbapedia, for the places whose page table maps to PokeAPI's areas; the Trophy Garden's Backlot rows ship with the backlot-mentioned and story-progress-national-dex conditions, and Shellos, Gastrodon and Unown looks as appearance. Towns that hold only gifts, trades or fossils are left out, and Solaceon Ruins ships as place rows. The Grand Underground's caves have no encounter rows: their species are in wildZones, with no rate or level. Each row's species and levels are checked against the game's wild file (encounter_bd), which is the higher tier. Gifts, trades, eggs, fossils and rows whose rate is no whole or half percent are not included. wildLevels holds the lowest and highest level of each forme in that file. Shining Pearl has its own file. (Bulbapedia Template:Catch/entrybdsp pages (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>The wild file is the check for every encounter row. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
| `champions` | `none` | zero rows in PokeAPI |
| `colosseum` | `present` | - |
| `crystal` | `present` | - |
| `diamond` | `present` | - |
| `emerald` | `present` | - |
| `firered` | `present` | - |
| `gold` | `present` | - |
| `green-japan` | `present` | - |
| `heartgold` | `present` | - |
| `leafgreen` | `present` | - |
| `legends-arceus` | `species-and-levels` with `wildPlaces` | No encounter rows. wildLevels holds the lowest and highest level of each forme in the game's wild file (encounter_la). The levels include alpha, space-time distortion and mass outbreak slots. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists levels, times and weather by place, from spawn tables. There is no rate. (Bulbapedia area pages (ADR 0005))<br>PokeAPI has no Hisui encounter data. ([PokeAPI/pokeapi#1017](https://github.com/PokeAPI/pokeapi/issues/1017)) |
| `legends-za` | `species-and-levels` | No encounter rows. wildLevels holds the lowest and highest level of each forme in the game's wild file (encounter_za). The Mega Dimension DLC has its own file. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
| `lets-go-eevee` | `present` | - |
| `lets-go-pikachu` | `present` | - |
| `mega-dimension` | `species-and-levels` | No encounter rows. wildLevels holds the lowest and highest level of each forme in the game's wild file (encounter_hyperspace_za, the Hyperspace file). ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
| `moon` | `present` | PokeAPI lacks some shaking-grass and other ambush encounters. Rows for areas and spots PokeAPI has none for are added from Bulbapedia, checked against PKHeX by location; a spot PokeAPI covers keeps PokeAPI's rows only. No rustling-grass rows are added. Places split into areas the page does not name, such as Poni Plains and Lush Jungle, and rustling trees are still missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `omega-ruby` | `partial` | Rows for areas and spots PokeAPI has none for are added from Bulbapedia, checked against the game's wild file by location. The Mirage spots, DexNav hidden Pokemon and places split into areas the page does not name are still missing. (Bulbapedia location pages (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>PokeAPI lists 526 rows against 1.5k to 4k for neighbouring games, and the backfill is still under way upstream. Upstream pull request #1542 adds the surfing and fishing encounters. ([PokeAPI/pokeapi#1542](https://github.com/PokeAPI/pokeapi/issues/1542))<br>Upstream pull request #1732 adds the Routes 101 to 110 encounters (2026-11-20). Other areas may still be missing. ([PokeAPI/pokeapi#1732](https://github.com/PokeAPI/pokeapi/issues/1732)) |
| `pearl` | `present` | - |
| `platinum` | `present` | - |
| `red` | `present` | - |
| `red-japan` | `present` | - |
| `ruby` | `present` | - |
| `sapphire` | `present` | - |
| `scarlet` | `species-and-levels-shared` with `wildPlaces` | No encounter rows. Scarlet, Violet, The Teal Mask and The Indigo Disk share one wild file (encounter_wild_paldea) with no version or DLC split. wildLevels is that whole file for this game, so a forme may be in the other version only (Oranguru and Passimian are listed for both) or in a DLC area only. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for the base game, by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Rows from Bulbapedia spawn tables add level ranges, times, terrain and weights, which are not percentages, and PKHeX adds fixed spawns and wild Tera battles. There is no method or rate, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `shield` | `present` | - |
| `shining-pearl` | `partial` with `wildLevels` `own` with `wildPlaces` | Place rows, not encounters: wildPlaces lists the Solaceon Ruins rows of Bulbapedia's page, with the room as spot and the page's percent as rate, because the rooms join to no PokeAPI area. (Bulbapedia Solaceon Ruins (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>Encounter rows are the walking, cave, surf, fishing, Poké Radar and swarm tables of the Sinnoh route, cave and city pages and the Honey Tree page on Bulbapedia, for the places whose page table maps to PokeAPI's areas; the Trophy Garden's Backlot rows ship with the backlot-mentioned and story-progress-national-dex conditions, and Shellos, Gastrodon and Unown looks as appearance. Towns that hold only gifts, trades or fossils are left out, and Solaceon Ruins ships as place rows. The Grand Underground's caves have no encounter rows: their species are in wildZones, with no rate or level. Each row's species and levels are checked against the game's wild file (encounter_sp), which is the higher tier. Gifts, trades, eggs, fossils and rows whose rate is no whole or half percent are not included. wildLevels holds the lowest and highest level of each forme in that file. Brilliant Diamond has its own file. (Bulbapedia Template:Catch/entrybdsp pages (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>The wild file is the check for every encounter row. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
| `silver` | `present` | - |
| `soulsilver` | `present` | - |
| `sun` | `present` | PokeAPI lacks some shaking-grass and other ambush encounters. Rows for areas and spots PokeAPI has none for are added from Bulbapedia, checked against PKHeX by location; a spot PokeAPI covers keeps PokeAPI's rows only. No rustling-grass rows are added. Places split into areas the page does not name, such as Poni Plains and Lush Jungle, and rustling trees are still missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `sword` | `present` | - |
| `the-crown-tundra-shield` | `present` | - |
| `the-crown-tundra-sword` | `present` | - |
| `the-indigo-disk-scarlet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Indigo Disk (the Terarium), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Rows from Bulbapedia spawn tables add level ranges, times, terrain and weights, which are not percentages, and PKHeX adds fixed spawns and wild Tera battles. There is no method or rate, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `the-indigo-disk-violet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Indigo Disk (the Terarium), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Rows from Bulbapedia spawn tables add level ranges, times, terrain and weights, which are not percentages, and PKHeX adds fixed spawns and wild Tera battles. There is no method or rate, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `the-isle-of-armor-shield` | `present` | - |
| `the-isle-of-armor-sword` | `present` | - |
| `the-teal-mask-scarlet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Teal Mask (Kitakami), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Rows from Bulbapedia spawn tables add level ranges, times, terrain and weights, which are not percentages, and PKHeX adds fixed spawns and wild Tera battles. There is no method or rate, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `the-teal-mask-violet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Teal Mask (Kitakami), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Rows from Bulbapedia spawn tables add level ranges, times, terrain and weights, which are not percentages, and PKHeX adds fixed spawns and wild Tera battles. There is no method or rate, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `ultra-moon` | `present` | PokeAPI lacks some shaking-grass and other ambush encounters. Rows for areas and spots PokeAPI has none for are added from Bulbapedia, checked against PKHeX by location; a spot PokeAPI covers keeps PokeAPI's rows only. No rustling-grass rows are added. Places split into areas the page does not name, such as Poni Plains and Lush Jungle, and rustling trees are still missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `ultra-sun` | `present` | PokeAPI lacks some shaking-grass and other ambush encounters. Rows for areas and spots PokeAPI has none for are added from Bulbapedia, checked against PKHeX by location; a spot PokeAPI covers keeps PokeAPI's rows only. No rustling-grass rows are added. Places split into areas the page does not name, such as Poni Plains and Lush Jungle, and rustling trees are still missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `violet` | `species-and-levels-shared` with `wildPlaces` | No encounter rows. Scarlet, Violet, The Teal Mask and The Indigo Disk share one wild file (encounter_wild_paldea) with no version or DLC split. wildLevels is that whole file for this game, so a forme may be in the other version only (Oranguru and Passimian are listed for both) or in a DLC area only. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for the base game, by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Rows from Bulbapedia spawn tables add level ranges, times, terrain and weights, which are not percentages, and PKHeX adds fixed spawns and wild Tera battles. There is no method or rate, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `white` | `present` | - |
| `white-2` | `present` | - |
| `x` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `xd` | `present` | - |
| `y` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `yellow` | `present` | - |
<!-- generated:end encounter-coverage -->

## One-time Pokémon and gifts

`dex.encounters.special` reads PKHeX's static, gift, Egg and trade lists and, for Champions, Bulbapedia's Roster Ranch page.

- **Location.** A PKHeX location number is turned into a pkdex location through `tables/pkhex-locations.json`. A number that joins to no location ships the row without `location`, and the build report lists them by game. PokeAPI has few of the places of Legends: Z-A, so most of its rows have none, and it has no Deep Colosseum.
- **Kind.** PKHeX marks trades and Eggs. `gift` and `static` are set only where PokeAPI says so for the forme and game, so games PokeAPI has no encounters for, such as those after Sword and Shield, mostly have no `kind`.
- **Asked for.** A trade's `asksFor` is absent where any Pokémon is taken, where no source says, and where either of two Pokémon is taken.
- **Weather spawns.** A Sword and Shield Pokémon that PKHeX lists with its weathers and with neither fixed IVs nor fixed moves is read as one that comes back, and is not in any lookup. This is pkdex's rule, not a flag in the source.
- **Roaming Pokémon.** A Pokémon that wanders its region, such as Johto's Raikou, has no `location`: PKHeX names one route of the roaming area, which is not where it is. The Galarian Articuno, Zapdos and Moltres wander too.
- **Gifts only Serebii lists.** A Champions gift that only Serebii lists ships as the base forme, with no gender, ball or `shiny`, because the page does not say. Its missing `shiny` does not mean it is never shiny.
- **Level ranges.** A row whose level is a range has no `level`.
- **No field.** The move a Dream World Pokémon arrives with out of several, that a Pokémon is an Alpha, that it is always shiny, and that the game picks its form at random are not recorded. A row with a random form names the species' base forme.
- **Champions.** Which first Pokémon leads to which tutorial team is not recorded. Champions has no levels: the special rows have none, and a gift in `Forme.events` reads 50, the level it battles at. A gift's held item has no field.
- **Shadow Pokémon.** Suicune's second row and Shuckle are snagged in Deep Colosseum only, which has no location, so they have no `places`. Murkrow's second row differs in its heart gauge, and no allowed source says it is the rematch.
- **Event gifts.** `Forme.events` gets PKHeX's gifts only where the forme has no event of the same generation, level and moves. Cards that fix no moves ship an empty `moves`. A PKHeX gift has no date or game, except the version group of the Brilliant Diamond and Shining Pearl, Legends: Arceus and Legends: Z-A cards.

## Raids and event outbreaks

`dex.encounters.raids` and `.outbreaks` hold the rows of PKHeX's raid, den and outbreak files, for Sword, Shield, Scarlet and Violet.

- No source says where a Tera raid den is or where an event Max Raid den is, so those rows have no `locations`. PKHeX gives a few ordinary dens no place either, among them the dens of Happiny, Chansey and Blissey.
- No row says when an event raid or event outbreak ran. The event numbers are read past.
- A random Tera type, gender, nature, ability slot, shininess or size is left out. Ordinary dens have no `dynamaxLevel`, because it varies from den to den.
- A PKHeX location number that joins to no place is left out of the row and listed in the build report. Numbers 50 and 200 of the event outbreaks are two of them.
- `ribbon` is an ID made from PKHeX's name for the ribbon or mark. pkdex has no ribbon records to look it up in.
- `weights` is the chance within the pool PKHeX's seed check draws from, not the chance of finding a den.

## Sprite gaps

These forms and items have no sprite URL. Nothing borrows a sprite for them unless the reason says so.

<!-- generated:begin sprite-gaps -->
| Type | Count | Reason | Examples |
|---|---|---|---|
| appearance | 4 | PokeAPI has no sprite for this look. Nothing borrows. | `koraidon/limited-build`, `koraidon/swimming-build`, `miraidon/aquatic-mode`, `miraidon/low-power-mode` |
| forme | 4 | PokeAPI has no pokemon row and no form row with sprites for this forme (the Tera Ogerpon looks). Nothing borrows. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| item | 26 | A Legends: Arceus drop material from tables/drop-materials.json: no PokeAPI row, so no PokeAPI sprite. | `apricorn`, `ball-of-mud`, `black-tumblestone`, `bugwort`, `caster-fern`, and 21 more |
| item | 210 | An item of tables/added-items.json: no PokeAPI row, so no PokeAPI sprite. | `amazing-butter`, `arboliva-oil`, `autographed-plush`, `aux-evasion`, `aux-guard`, and 205 more |
| item | 15 | No PokeAPI sprite exists for this item, or the item has no PokeAPI row. | `berry`, `berserk-gene`, `bitter-berry`, `burnt-berry`, `gold-berry`, and 10 more |
<!-- generated:end sprite-gaps -->

## Game mechanics

Each version group carries `mechanics`: which of nine mechanics its games have. `not-in-sources` means no source pkdex reads shows the state, which is not the same as `absent`. The citation of each state is in `tables/mechanics.json`.

Some mechanics of one game have no field, because no source pkdex reads supplies their data:

- Legends: Arceus: the Agile and Strong styles' power, the Strong style's accuracy and the three styles' action times (speed values) ship as `Move.styles` (see [Style values](#style-values)). Effort levels ship as `dex.effortLevels` and status conditions as `dex.statusConditions`; the rules they cannot express are in [Effort level rules](#effort-level-rules) and [Status condition rules with no field](#status-condition-rules-with-no-field).
- Legends: Z-A and Mega Dimension: the move list's columns all ship. Duration, wind-up and execution frames and range are `Move.duration`, `Move.windUpFrames`, `Move.executionFrames` and `Move.range`, from the za-textport dump ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-23-legends-z-a-duration-frames-and-range-ticket-135), ticket 135). The dump states no unit for the cooldown, duration or range (the cooldown's is seconds on community evidence, see [Legends: Z-A cooldown unit](#legends-z-a-cooldown-unit)), or what a range of 99 stands for, and the frame rate is not stated. Cooldowns come from the same dump table ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-23-legends-z-a-cooldowns-from-the-za-textport-dump-ticket-160), ticket 160). Base-move cooldowns ship as `Move.cooldown` ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-legends-z-a-move-cooldowns-from-bulbapedia-ticket-126), ticket 126), and the Plus Move and Rogue Mega Evolution variants as `Move.plusMove` and `Move.rogueMega` ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-16-legends-z-a-plus-move-and-rogue-mega-evolution-variants-ticket-134), ticket 134). A variant ships only where Bulbapedia's power agrees with the dump's, except the seven Rogue Mega variants of moves 40, 84, 86, 202, 341, 670 and 710, which ship the dump's own row. The Plus Move `power` is the dump's variant row, without the Plus Move damage bonus. Bulbapedia's page figure is that power times 1.2 for all 253 damaging moves (its Plus Move page states 20% more damage on a neutral hit and 30% on a super effective one), and the build ships a value only where the page's power equals the dump's times 1.2. That the dump's power is the one before the bonus is an inference (the dump repeats the base power, differs only where the Plus Move changes it, and the page equals it times 1.2), and the 20% and 30% rest on Bulbapedia alone: PKHeX holds only Plus record legality, and no higher-tier source states them. The multipliers are not data and are not applied ([ticket 150](../.plan/maps/all-generations/tickets/150-za-plus-move-power.md)).
- Let's Go: awakening values.

Champions calculates stats with its own formula. pkdex ships base stats and no calculated stats, so the formula has no field. `@pkmn/mods` holds it as code: outside the level clause rule, HP is the base stat plus the Stat Points plus 75, and any other stat is the base stat plus the Stat Points plus 20, before the nature.

## Legends: Z-A and Mega Dimension data

The Legends: Z-A and Mega Dimension groups read a game data dump, projectpokemon/za-textport, for the values no other source gives. Both groups take the same rows, because the dump has one Pokémon table and one move table for the game and its DLC.

The dump fills, for the 514 formes and 340 moves of the roster: base stats (so Meditite and Medicham Attack has a value), types, abilities, the hidden slot, effort yields, egg groups, catch rate, base friendship, and the move fields `type`, `power`, `critRatio`, `drain`, `heal` and `recoil`. Only numbers and ids are read, and no game text.

The dump holds no final `baseExperience`, so both groups read it from PKHeX's `personal_za` table, for all 514 formes. The build checks each value against the dump's parts.

`Species.catchRate` and `Species.baseFriendship` are one value per species, so they come from the default forme's row. Two other formes differ in the dump: Hoopa Unbound has friendship 50 (the species has 100) and Galarian Stunfisk has friendship 50 (the species has 70). Their value ships as `Forme.baseFriendship`.

What the dump does not give stays a `no-source` marker:

- Whether a forme's hidden ability is handed out in the game (`hiddenAbilityUnreleased`). The dump says only that a hidden slot exists.
- Ability slots of the 37 formes that Legends: Z-A added (new Megas). Their rows copy the base species' slots, so they are not read, and such a forme keeps the abilities of the snapshot.
- Move effect structure the dump has no field for: `ailments`, `multihit`, `ohko`, `statChanges`, `effect` and `shortEffect`. The first four, `hpCut` and three durations come from Bulbapedia (below); `effect` and `shortEffect` stay markers.

What Bulbapedia gives for Z-A moves, and what is still missing:

- `ailments` and `statChanges` come from the move box or the official description of each move. A stat change is one stage, and a slower movement ships as Speed. A damaging move whose description names no effect has none, and a status move needs a statement. A chance no page gives is `no-source`. Where the box and the description differ, the description decides the effect and the box only the chance.
- `no-source`: the effects of Salt Cure, Stone Axe and Spectral Thief, the continual damage of Fire Spin, Whirlpool, Sand Tomb, Magma Storm and Infestation (no status code holds it), and effects that hold only under a condition.
- `multihit` covers the 17 moves whose move list states a count, and their variants. Every other move is `no-source`.
- `hpCut` covers Substitute, Self-Destruct and Explosion. Curse for a Ghost user and every other move are `no-source`.
- `ohko` is `false` on Fissure and Sheer Cold, the two such moves in the game.
- Durations of Meteor Beam, Plasma Fists and Rage Fist come from Bulbapedia, because the dump holds 0. The dump wins for Power-Up Punch and Spicy Extract. All five are recorded conflicts. The durations of status conditions are not given.

The game has no PP and no accuracy in play. A move has a cooldown and a base power, and the mechanics table marks `accuracy` and `pp` as `absent`, so `Move.accuracy` and `Move.pp` read `did-not-exist`. `HitPer` in the dump's `waza_param_array.json` is a hit chance in an animation table, not accuracy, and is not read. The same table's timing, range and cooldown columns are read (ticket 135).

Abilities, hidden abilities and breeding are `stored` in these groups: the dump holds a value for each species and it has no effect in play, so the value ships.

Where the dump and another source disagree, the build fails unless an `exceptions/history-conflicts.json` entry records which one wins. Two entries exist, both for the top-level Attack of `starmie-mega`.

### Legends: Z-A cooldown unit

`Move.cooldown`, and the `cooldown` of `Move.plusMove` and `Move.rogueMega`, is in seconds. No official source states this, and the za-textport dump gives the number (`WazaRecastTime`) with no unit. The evidence is community analysis of the game: Lusamine's [disassembly of the move cooldown calculation](https://gist.github.com/Lusamine/4658887c1df5edbb656e58398e9411cb) in version 2.0.0 (the pinned dump is 2.0.2), and a [timed test by another player](https://www.smogon.com/forums/posts/10751748) on Smogon. Neither is a build input, and no value is taken from them ([ticket 151](../.plan/maps/all-generations/tickets/151-za-cooldown-unit.md)). For the two variants the unit is an inference: the values are the same column of the same table, and no variant was tested on its own.

The number is the base cooldown. By the same analysis, each point of Speed above 25 takes 0.03 s off the wait, down to 3 s, and Drowsy halves what each update takes off, which doubles the wait. pkdex has no field for the Speed rule; drowsy's doubling is `cooldownMultiplier` in `dex.statusConditions`. The units of `Move.duration` and `Move.range` are not known.

## PKHeX personal table data

The per-game groups from Red and Blue to Scarlet and Violet read the personal tables of kwsch/PKHeX (22 tables, GPL-3.0-or-later, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)). A table is the game's own value, so it wins over PokeAPI and `@pkmn` where they disagree, and each disagreement is an entry in `exceptions/history-conflicts.json` (736 today, most of them Scarlet and Violet friendship and base experience against PokeAPI's snapshot).

The tables fill, per game: types, base stats, ability slots, effort yields, egg groups, gender ratio, growth rate, hatch cycles, base friendship, base experience, catch rate, height and weight. They close the Let's Go effort yields and egg groups, and the Legends: Arceus abilities, effort yields and egg groups.

What the tables do not give stays a `no-source` marker:

- Red/Green and Blue (Japan), Colosseum, XD, Legends: Z-A, Mega Dimension and Champions have no PKHeX table here; the Z-A groups take only base experience from `personal_za`, as above. XD has the Pokemon-XD-Code tables below. Red/Green and Blue (Japan) take catch rate and base experience, and no other value, from the Red and Blue table ([ticket 162](../.plan/maps/all-generations/tickets/162-raticate-catch-rate.md), [ticket 172](../.plan/maps/all-generations/tickets/172-japanese-groups-base-experience.md)). Both are inferred: no approved source has a table labelled Japanese Red, Green or Blue, and none states that their values equal Red and Blue's. The evidence for base experience is that PKHeX's value is the same for all 151 species from Red and Blue through FireRed and LeafGreen, pret's pokered agrees with it, PKHeX reads Japanese saves other than Yellow with the Red and Blue table, and no source read reports a Japanese difference. A species difference no source has reported would not show. A source labelled as Japanese would win for the species and fields it covers.
- The Generation 1 and 2 tables have no effort yield (those games use stat experience), and Generation 1 has no gender, friendship, hatch cycles or egg groups. Generation 2 has no friendship byte: its value comes from pret (see below).
- Height is not read in Black, White, Black 2 and White 2: the table stores decimetres.
- Rows that repeat another forme's values are not read: the ability slots of Totem and Zen formes, the Generation 3 Deoxys row and the gender ratio on the default row of the four species with a male and a female forme (Meowstic, Indeedee, Basculegion, Oinkologne), which is that forme's share.
- Oinkologne's gender ratio is 4 of 8 female, its pre-evolution Lechonk's in PokeAPI. PokeAPI gives Oinkologne 0, the male forme's share, and no source states a ratio for the whole species. Evolution keeps the gender, so the build takes the pre-evolution's ratio when a species has a male and a female forme and PokeAPI's own ratio forbids one of them ([ticket 164](../.plan/maps/all-generations/tickets/164-oinkologne-gender-ratio.md)).
- Yellow's table holds a held item number in place of two catch rates: 163 (Light Ball) for Pikachu and 96 (Twisted Spoon) for Kadabra. The game writes those numbers over the catch rate byte of the starter Pikachu and of an obtained Kadabra, and they become the held item after a trade to Generation 2. A wild battle uses the species' own rate. The build does not read the two values, so Yellow shows the top-level 190 and 100, which are also the values in the Red and Blue table and in pret's pokeyellow, a check and not a build input ([ticket 163](../.plan/maps/all-generations/tickets/163-yellow-pikachu-kadabra-catch-rate.md)).
- Let's Go and Legends: Arceus rows can copy the values of earlier games for species the game did not change, and the build reads them as the table holds them. A row alone does not prove the game uses the mechanic, so the mechanics table still marks both groups' abilities and Let's Go's effort yield as `not-in-sources`.
- The four Tapus' hidden ability (Telepathy) shows in Sun and Moon and Ultra Sun and Ultra Moon because the table holds it. PKHeX's encounter and gift data for those games fixes their first ability, so `exceptions/unreleased-hidden.json` marks the slot `hiddenAbilityUnreleased` there, and the table is not what sets the mark. The hidden slot of the small and large Pumpkaboo and Gourgeist sizes (Insomnia) and of Vivillon Fancy (Friend Guard, from the species row: the table has no row of its own for a pattern) comes from the table in the same way, and `exceptions/unreleased-hidden.json` marks it in `x-y`, `omega-ruby-alpha-sapphire`, `sun-moon` and `ultra-sun-ultra-moon`. PKHeX's wild slot files, Friend Safari list, gift databases and egg rules hand out no such Pumpkaboo with it (the Friend Safari holds only the average size, and the Super size is the one with hidden-slot gifts), no Gourgeist at all, and no Fancy Vivillon with it (every Fancy gift is first or second ability). The Gourgeist conclusion is an inference from evolution, and the Fancy conclusion rests on PKHeX alone. The Poké Ball pattern is an appearance of Vivillon and shows the species' slot.


## PKHeX wild level data

PokeAPI has no encounter rows for Legends: Arceus, Brilliant Diamond, Shining Pearl, Scarlet, Violet, Legends: Z-A and Mega Dimension. For these seven games the build reads the wild files of kwsch/PKHeX (the same pin as the personal tables, GPL-3.0-or-later, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)) into a **wild level index**: for each forme the game's file lists, the lowest and highest level over all its slots. It is not an encounter list. The files hold no rate, and a method only for Brilliant Diamond and Shining Pearl, so the index has no method, place, rate or condition, and the encounter lists of these games stay empty. Their `coverage` is `species-and-levels` (or `species-and-levels-shared`), and the rows are in `wildLevels` of the encounter block and in `indexes/forme-wild-levels/{formeId}.json`.

Read a row narrowly:

- A forme with no row is not thereby absent from the game. The files leave out static, gift, trade and Grand Underground encounters (the Underground's species ship as [zone rows](#grand-underground-caves), so a forme can have zones and an empty `wildLevels`), and the pairs of species and form that pkdex cannot map are left out (below).
- `minLevel` and `maxLevel` are the lowest minimum and the highest maximum over all the forme's slots in the file, across every area and every slot kind. Legends: Arceus includes alpha, space-time distortion and mass outbreak slots. It is not a level range that holds in one place.
- Brilliant Diamond and Shining Pearl read their own files (12 species only in Brilliant Diamond, 13 only in Shining Pearl). Legends: Z-A and Mega Dimension read `encounter_za` and the Hyperspace file `encounter_hyperspace_za`.
- **Scarlet and Violet** read one file, and so do The Teal Mask and The Indigo Disk. It has no split by version or DLC, and version exclusives appear both ways (Oranguru and Passimian each have 17 slots). The index is shipped for Scarlet and Violet as the same rows, with the `species-and-levels-shared` state: a row does not say the forme is in this version, and a forme may be in a DLC area only. The DLC games stay `none`, because splitting the file by location number would be a guess.
- A (species, form) pair is mapped to a pkdex forme through `tables/pkhex-formes.json` (and `tables/za-textport-formes.json` for the two Z-A files). A pair with no forme in the map (Unown letters, Burmy cloaks, Shellos and Gastrodon seas, Deerling and Sawsbuck seasons, Vivillon patterns, Flabébé, Floette and Florges colours, Minior cores and Tatsugiri's other colours, which pkdex holds as appearances or does not map) is left out and counted in the build report. Where one pair names several formes (Genesect's drives, Tatsugiri), only the species' default forme is that pair's.
- Not read for levels or tables: the Grand Underground files of Brilliant Diamond and Shining Pearl (the layout is the overworld one, but each file holds over 23,000 slots in 75 areas and nothing in it says how they apply, so what a level there means is not unambiguous). Only the species they name are read, as the check on the [zone rows](#grand-underground-caves). Also not read: the static, gift and trade encounters of every game, which are C# source and not files. Raid and outbreak files are not read for this index; their rows are in [raids and event outbreaks](#raids-and-event-outbreaks). Pokemon GO files are not read.
- A game may hold both kinds of rows (ticket 111). Its coverage then stays `present` or `partial` and its `wildLevels` list is the file's summary beside its encounters: a forme can have a wild level row and no encounter, a forme with encounters can have no wild level row (a static or gift encounter), and the two level ranges can differ, because the file's range spans every slot of every area. Neither list replaces the other.
- PokeAPI is not overridden anywhere. Omega Ruby and Alpha Sapphire stay `partial` from PokeAPI, and no PKHeX value is added to their rows.

## XD table data

The `xd` group reads two exports of PekanMmd/Pokemon-XD-Code (the move table and the species table, GPL-2.0, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)). The table is XD's own value, so it wins over PokeAPI and `@pkmn` for XD, and each disagreement is an entry in `exceptions/history-conflicts.json` (37 today: the accuracy of 31 ordinary moves and 3 Shadow moves, where PokeAPI gives none; Shadow Panic's accuracy; Endure's priority; and Spit Up's power).

The species table fills, for XD: types, base stats, ability slots, catch rate, base experience, base friendship, gender ratio and growth rate. The move table fills the 18 Shadow moves' number, PP, flags, power, accuracy and priority at the top level and in `moveSnapshots`, and their critical hit ratio, stat changes and ailments where the move's effect number is one that ordinary moves share.

What the tables do not give stays a `no-source` marker:

- Colosseum has no table. The repository's Colosseum folder holds name lists, and the XD tables do not describe Colosseum, so no XD value is applied to it. Shadow Rush's top-level values are XD's, and its `history.colosseum` holds what differs: power 90 and a cost to its user of 1/16 of its maximum HP (`hpCut`), from Bulbapedia's Shadow Rush page. Its `effect` and `shortEffect` there are `no-source`, because PokeAPI's text gives a Hyper Mode rule that does not fit Colosseum and no allowed source gives another. The cost is rounded down, with a random one more or less, and Hyper Mode adds a 90% chance of a critical hit; neither has a field.
- XD's species table has no egg groups, hatch cycles, height or weight, and no item price. Those stay `no-source`.
- Four Shadow moves (Shadow End, Shadow Sky, Shadow Shed and Shadow Half) have effect numbers no ordinary move shares. Their effect fields come from Bulbapedia's one-line description of each move, held to the 14 Shadow moves whose effect number is read: `critRatio` stays `no-source`, since no description gives a ratio, no stat change, ailment, drain, heal, multi-hit or one-hit knockout is set, and Shadow End has no `recoil`, since its self damage is a share of the user's HP and not of the damage dealt. Bulbapedia is `community-compiled`. Nothing of a higher tier checks these four moves' other fields. PokeAPI's effect text checks only the HP cut, weather and screen removal. Shadow Sky's weather (`weather`, with its turns), Shadow Shed's screen removal (`removesScreens`, the moves PokeAPI's effect text lists) and Shadow Half's HP cut (`hpCut`) are filled from the sentence and held to PokeAPI's effect text; the build stops if they disagree. Shadow Half's cut is of current HP, a reading Bulbapedia's own Shadow Half page gives and neither the Shadow move page nor PokeAPI names. Shadow End's `hpCut` is half of the user's current HP: the sentence says the damage rebounds on the user and gives no fraction, so the fraction and base come from PokeAPI's effect text ("User takes 1/2 of its current HP in recoil."), and the build stops if the text gives no such loss. Rock Head does not stop it, and no field records that. Shadow Mist's evasion drop comes from the XD effects file, and Bulbapedia agrees. Number, PP, flags, power, accuracy and priority are filled for all five.
- The type chart for the Shadow type is not in the tables. The XD type table has 18 rows of 18 effectiveness values and no Shadow row or column. PKHeX has no type chart, and the TeamOrre XD decompilation holds no battle or type code. In the games a Shadow move's effect on a Pokémon depends on whether the Pokémon is a Shadow Pokémon, which a per-type chart cannot hold (for a Pokémon of two types it would multiply twice), so the cells stay `no-source` until a source supplies numbers and the model says how they combine.
- The Shadow type rule, from the Veekun Shadow type page (https://veekun.com/dex/types/shadow) and the Smogon Colosseum and XD mechanics guide (https://www.smogon.com/ingame/guides/colosseum_xd_mechanics_guide), with Serebii's XD Shadow attacks page (https://www.serebii.net/xd/shadow-attacks.shtml) as a cross-check: in XD a Shadow move is super effective against a Pokémon that is not a Shadow Pokémon and not very effective against a Shadow Pokémon, whatever its types, and in Colosseum Shadow Rush is neutral against everything. The sources give no multiplier table, so the 37 cells stay `no-source` and none is invented.
- The table has no field for the flags Metronome, Mimic and Sleep Talk, so a Shadow move's flags hold only the six it has.
- Waterfall has effect 0 and no effect chance in the table, where `@pkmn` gives it a 20% flinch in Generations 2 to 4. The build does not overlay ordinary moves' effects from the table, so Waterfall's flinch stays as `@pkmn` gives it.

## Colosseum and XD lists from Almar's Guides

The `colosseum` and `xd` groups read the Colosseum and XD list pages of Almar's Guides (almarsguides.com) for numbers only, as a `community-compiled` source ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-web-sources-for-colosseum-and-xd), [ADR 0006](./adr/0006-source-trust-tiers.md)). The site's terms forbid copying its text and design and say nothing about reading it by program; the user decided to keep it on 2026-12-10. It fills only a field that has no value, and it never overrides PokeAPI, `@pkmn` or Pokemon-XD-Code:

- Item buy prices for both games, from the item and TM lists (about 217 items per game). PokeAPI prices only a handful of items for these games. An item the list names with no price stays unpriced. The `item.price` markers of both groups fall from 10 to 0 in the fixture build.
- Colosseum base experience, base friendship and catch rate from its species list, which holds every species. Its values match PKHeX's Emerald table and XD's own tables where they overlap.
- The held item of a Shadow Pokémon in either game, where PokeAPI lists none for that species and game (Ariados with Silver Powder in Colosseum).

Where a value in the lists differs from what ships, the build warns, and `exceptions/history-conflicts.json` records it. The shipped value (PokeAPI's or `@pkmn`'s) stays: 31 Colosseum move accuracies and Spit Up's power.

Not shipped, and left open:

- The Shadow Pokémon rosters ship as `Forme.shadowPokemon` from Bulbapedia's List of Shadow Pokémon (ticket 128). PKHeX's encounter lists, a game-data source, check the level, heart gauge and purified moves, and the build fails on a disagreement. No higher tier holds the Shadow moves or the catch rate, and nothing but Bulbapedia gives Colosseum's catch rate. Where Almar's XD list differs (10 rows on the fourth move, and Togepi's level and moves), the build reports it and Bulbapedia's row ships. Three rows are `eReader` (Japanese games only), and PKHeX gives no heart gauge for them, so theirs is Bulbapedia's alone. PKHeX's second Murkrow entry, with another heart gauge, is not shipped. Suicune's Hydro Pump in Deep Colosseum is not shipped.
- A list is a table of every entry the site holds, so Almar's never decides presence. Colosseum has only Shadow Rush among the Shadow moves because Pokemon-XD-Code's Colosseum move list names no other, which Bulbapedia's Shadow move page must match ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-23-colosseums-shadow-moves-tickets-167-and-181)). Its ordinary moves stay `unknown`.
- Almar's lists for XD are read for items, TMs, Shadow moves and Shadow Pokémon, and for a sample of species and move pages as a check against the XD tables. They add nothing to XD species and moves.

## Legends: Arceus move values from Serebii and PKHeX

The `legends-arceus` group changes move values and no pinned `@pkmn` mod holds them. Two sources fill what they give ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-serebii-and-pkhex-for-legends-arceus-moves-user-decision), [ticket 106](../.plan/maps/all-generations/tickets/106-batch-c-legends-web-sources.md)):

- `pp` of all 177 moves from the PP table of PKHeX's `MoveInfo8a.cs` (`game-data`, numbers only).
- `power` and `accuracy` of the 177 moves from Serebii's Legends: Arceus attacks page (`community-compiled`, `updates: manual`, numbers only). Its PP equals PKHeX's for 177 of 177 moves, its 177 moves are exactly the group's move roster, and the move mastery page repeats its power and accuracy for the 148 moves that have them. The build checks all three.

Spikes, Stealth Rock and Double Hit: the list page gives a category that differs from the main games'. Their own pages settle it, so `category` ships as physical for Spikes and Stealth Rock and status for Double Hit in this game.

`critRatio` of the 153 moves that had none, from each move's own Serebii page ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-legends-arceus-crit-ratio-from-the-per-move-pages-ticket-114), [ticket 114](../.plan/maps/all-generations/tickets/114-arceus-crit-ratio.md)). The page gives the base critical hit rate in percent, and `critRatio` is `@pkmn`'s stage plus one (1 is the base stage, 2 one stage up), so a rate of 4.17% reads as 1 and 12.5% as 2. A status move shows None and holds 1, as every status move does. The rule is checked against `@pkmn`'s Generation 8 value on the same page's Sword and Shield block (144 of 144) and against the shipped stage of every move whose rate is the same in both blocks (142 of 142), and a rate outside it fails the build. 151 moves keep their shipped value, so they have no overlay and no marker. Dragon Claw and X-Scissor read 12.5% (ratio 2) in this game, where Generation 8 and 9 hold 1. Spikes, Stealth Rock and Double Hit are read like the rest, with the category their own pages give.

Effects come from two readings ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-23-legends-arceus-effect-numbers-come-from-per-move-pages-ticket-141), [ticket 169](../.plan/maps/all-generations/tickets/169-fill-arceus-effect-numbers.md)). The effect sentences of Serebii's attacks pages and Bulbapedia's move list say which effects a move has (ticket 121), and a damaging move whose sentences name no effect has none. Bulbapedia's page of each move gives the chance, the shares of HP and the statuses, and its `Stat modifier` page gives the size of a stat change. Serebii's 153 approved per-move pages can veto a number, a status or a stat name, and Serebii saying nothing vetoes nothing. The pinned PKHeX table holds none of these numbers.

- The top-level fields hold the Standard style. `styles.critRatio`, `chance`, `drain`, `recoil`, `heal` and `hpCut` hold the Agile and Strong values, and `styles.turns` how long the effects last in each style (tickets 183 and 185). A missing style value beside a top-level one is not known, not the Standard value. A style value stands only beside a top-level value of its field, so Draining Kiss's `drain`, Head Smash's `recoil` and Rest's `heal` have none. Serebii's pages can veto a Strong crit ratio, chance or share and the turns. The Agile crit ratios, chances and shares rest on Bulbapedia alone. Struggle has no Agile or Strong style.
- `styles.critRatio` is on the 15 moves with a high critical-hit ratio: 2 in the Agile style and 3 in the Strong one. Serebii's approved pages cover 11 of them and give a Strong rate of 50%. Ceaseless Edge, Dire Claw, Esper Wing and Stone Axe rest on Bulbapedia alone.
- Iron Tail has no Agile chance: Bulbapedia gives 0%, which contradicts its own 2 Agile turns.
- No `styles.turns`: Focus Energy. Its effect has no field.
- A stat change is one stage up or down, and a change to Attack or Defense reaches the special stat too. A change of action speed is in `styles.actionTime`. The obscured, primed, fixated and splinters states are `ailments[].volatile` codes on the moves that cause them; a damaging move takes one only where its statuses are known. The size of the obscured effect is not given.
- A move that costs a share of maximum HP has no `recoil`, which means a share of damage dealt. It has `hpCut`: Struggle 25%, Steel Beam 50%, Self-Destruct 80%, Chloroblast 50% (Standard style). Every other move holds `no-source` in this game.
- Outside this game `hpCut` is the share of HP every successful use takes from the user, read from `@pkmn`'s effect text, and all of the user's current HP for a move that makes its user faint. A move without it has no such cost. Curse (only a Ghost pays) and the crash damage of Jump Kick, High Jump Kick, Axe Kick and Supercell Slam (only a miss pays) are left out, and a failed use, rounding and ability exceptions are only in the effect text. Struggle's `hpCut` starts in Generation 4; before that its cost is `recoil`. The Z-A groups hold a cost for Substitute, Self-Destruct and Explosion only.
- Vetoed, so `no-source`: Rest's `heal` (Bulbapedia 75%, Serebii 50%), Head Smash's `recoil` (50%, 25%) and Draining Kiss's `drain` (75%, 50%).
- Bulbapedia alone, with no Serebii value to compare: `ailments` of Barb Barrage, Bitter Malice, Bleakwind Storm, Infernal Parade, Thunder Wave and Wildbolt Storm, `statChanges` of Headlong Rush, Shelter, Take Heart, Triple Arrows and Victory Dance, Lunar Blessing's `heal` and Wave Crash's `recoil`. The build report lists these, the vetoed values, and the values where Serebii gives a matching number or name. Liquidation's `statChanges` are among the last on their chance alone: Serebii names no stat there, so the stats rest on Bulbapedia.
- Tri Attack and Dire Claw (`ailments[].oneOf`), Springtide Storm (`statChanges[].forme`), Mystical Power (`statChanges[].when`), Power Shift (`swapsStats`), Sandsear Storm's burn and the categories of Spikes, Stealth Rock and Double Hit come from Bulbapedia's page of each move. Psychic and Psyshield Bash hold their stat changes with a `no-source` chance: the description says "may" and no page gives a number.
- A status move takes a field only where its page states it. Spikes, Stealth Rock and Double Hit ship Bulbapedia's category, which Serebii agrees with. `ohko` is empty on a move read unless a sentence says it knocks out in one hit, and the 177-move read did not exercise that rule.
- The 24 moves that `@pkmn` holds no entry of in this group (such as Psyshield Bash and Wave Crash) take these effect fields and the `power`, `accuracy` and `pp` above. Their `critRatio` is described in the next paragraph. They also ship [`styles`](#style-values). Their `effect` and `shortEffect` are `no-source`, as for the other 153 moves. Their other values are the snapshot's.

Serebii's 153 approved per-move pages do not cover those 24, so their `critRatio` comes from Bulbapedia's page of each move, where it names a critical hit stage (`Crit. stage +1`): Ceaseless Edge, Dire Claw, Esper Wing and Stone Axe hold 2 ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-23-legends-arceus-crit-ratio-of-the-moves-with-no-pkmn-entry-ticket-171), [ticket 171](../.plan/maps/all-generations/tickets/171-arceus-moves-without-pkmn-entry.md)). The other 20 are `no-source`: a page that names no stage is not read as the base stage. Triple Arrows' critical hit boost is an effect on the user, not the move's own stage, so it is among the 20. No higher tier checks the four. For the other 153 moves the pages name a stage on exactly the 11 that Serebii's pages give a ratio of 2.

Not shipped, and open: the per-Pokémon drop items of the `itemscarried` page (`HeldItem` is a held item, and this game has none). Serebii's item pages hold effect text and locations only.

## Style values

`Move.styles` (ticket 123) holds the Agile style's power and the Strong style's power and accuracy of a Legends: Arceus move, in the `legends-arceus` history only ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-legends-arceus-style-values-ticket-123)). Of the 177 moves in that group (the 24 with no `@pkmn` entry among them, ticket 173), all 177 ship styles (154 with power or accuracy values, 23 with the action time alone) and none is left without (a move whose Agile and Strong power are dashes and whose Strong accuracy equals the standard one still ships its action time). The counts are those of the fixture build of 2026-12-30, which runs on committed trimmed sources; the real build was not rerun.

- The speed values ship as `Move.styles.actionTime` (ticket 142): the user's Standard, Agile and Strong action time modifier and, for a move with a target, the target's Standard (also the Strong style's) and Agile one. A move whose Serebii table lists no target values (21 of the 177) has no `target`. They come from Bulbapedia's `Action speed` page and Serebii's Speed Value tables, which agree on all 177 moves on the revision read (4614232). Both are third-party compilations and no higher tier holds the numbers (PKHeX's `MoveInfo8a` has no such table, ticket 132), so every action time rests on those two pages alone.
- The Strong accuracy of a status move has no cross-check: Serebii's mastery page has no Power & Accuracy table for status moves, so seven of them (Dark Void, Hypnosis, Poison Gas, Poison Powder, Sleep Powder, Stun Spore, Thunder Wave) ship Bulbapedia's value alone, a `community-compiled` source with no higher tier to check it against.
- The Agile style's accuracy is the standard style's on Bulbapedia, whose Standard and Agile accuracy share one column (Serebii's table has no Agile accuracy column), so it has no field.
- A style value of a damaging move is checked three ways: Bulbapedia's Standard power and accuracy against the shipped values (power and accuracy come from Serebii's attacks page; PKHeX's Arceus table gives PP only, as read in ticket 132: the pinned `MoveInfo8a` holds the PP array and the dummied moves, no power, accuracy or effects), and its Agile power, Strong power and Strong accuracy against Serebii. Serebii's Strong accuracy of 0 (Struggle) is no value and is skipped, so that move's Strong accuracy (Struggle, the one move on the revision read) is Bulbapedia's alone with no higher-tier check, and 101 reads as never missing (`always`). On the revision read (4682828), every one of the 148 moves with a Serebii table agrees with Bulbapedia.

## Wild held items and zones from Serebii (batch D)

Serebii's lists add wild held items for six games and a zone record for two ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-encounters-and-held-items-batch-d), [ticket 107](../.plan/maps/all-generations/tickets/107-batch-d-encounter-and-held-item-sources.md), [ticket 108](../.plan/maps/all-generations/tickets/108-wild-zone-record.md)). Numbers and ids only, `community-compiled`, `updates: manual`.

- Brilliant Diamond and Shining Pearl: 179 rows each. The page lists 10 species with the same item in both slots at 90%, which PKHeX's item slots (50% and 5%) do not confirm, so those rows are left out. Scarlet and Violet: 40 rows each, with Oricorio left out. Scarlet and Violet have no second source.
- Sword and Shield: 226 rows each (208 formes), from one Serebii page of 217 rows ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-sword-and-shield-wild-held-items-from-serebii-ticket-115), [ticket 115](../.plan/maps/all-generations/tickets/115-swsh-wild-held-items.md)). The page marks the Alolan and Galarian forms by icon, and eleven rows go to their own formes. The rows are checked against PKHeX's Galar table, which has three item slots (50%, 5% and 100%): 208 of 217 rows agree on item count, chances and item. Nine species (Lapras, Snorlax, Mew, Shuckle, Miltank, Celebi, Jirachi, Munchlax and Volcarona) carry one item in two slots, the page lists 100% for them and the table does not confirm it, so they have no row. The page has no DLC species and no DLC row, so The Isle of Armor and The Crown Tundra stay `not-in-sources`. A forme with no row is not thereby item-less.
- `WildZone` holds the zone each forme appears in for Legends: Z-A (20 zones, 171 species) and Legends: Arceus (5 areas, 148 species): 450 rows for 291 formes. It has no rates, levels, times or conditions. Vivillon in two Z-A zones is left out, as its pattern formes cannot be placed from the page.
- `Drop` and `DropTier` hold what Legends: Arceus Pokémon drop after a battle, which are not held items: 894 rows for 224 formes (with Alpha rows apart) and 19 tier rows for the Grit materials, from Serebii's items carried page alone (`community-compiled`, [ticket 120](../.plan/maps/all-generations/tickets/120-arceus-drop-record.md)). The chance is a whole percent. No second source checks a row: PKHeX has no drop table, so the build checks the page's shape, the forme join and the roster only. 26 materials of the Hisuian items (apricorns, mushrooms and the like) ship as item records from `tables/drop-materials.json` (ticket 131), so every `Drop.item`, `DropTier.item` and `EffortLevelRules.grit[].item` names an item `items.get` knows. Such a record holds the name (read against PKHeX's item names) and `introducedIn` 8, and no other field: no effect text, no price and no sprite (each is on the sprite-gap list). The record's mechanics fields (fling, natural gift) carry the same markers as any item of that game. The 26 read `present` in the legends-arceus presence of `items` (next entry).
- Item presence in `legends-arceus` is `partial` (tickets 139 and 157): the 285 items that PKHeX's bag lists name and pkdex has a record of read `present` (`ItemStorage8LA.cs`, item numbers only, joined by `tables/pkhex-arceus-items.json`). Every other item reads `unknown`, never `absent`: nothing shows that the lists hold every item of the game. One listed number marks no item: Strange Ball, which the same file also lists as unreleased.
- Brilliant Diamond and Shining Pearl route pages: built from Bulbapedia, not Serebii (see [BDSP encounter rows](#bdsp-encounter-rows)). Not used: pokemondb's Paldea pages (its terms say no), the Hematite sheet and PowerPyx.

## Grand Underground caves

The 18 biome caves ship as `WildZone` rows of kind `grand-underground` for Brilliant Diamond and Shining Pearl, from the same Bulbapedia pages ([ticket 156](../.plan/maps/all-generations/tickets/156-grand-underground-areas.md), [ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-23-grand-underground-species-ticket-177)): 1,572 rows (782 and 790) for 203 formes. pkdex adds no location or area for them.

- No rate ships: nearly every visible row's rate reads "Varies". A rare row's `rareShare` is a share of the cave's rare spawns, not a chance of meeting the Pokémon.
- Levels are one table for all caves (`dex.locations.undergroundLevels()`), not a field of the rows.
- The pages do not say which sea a Shellos or Gastrodon is from, and the row is on the species' one forme.
- Each game's species are the species of PKHeX's underground file, both ways, or the build fails. Which cave a species is in rests on Bulbapedia alone.
- The objective that adds a visible spawn is `unlock`. What the slots of the game's underground files mean and the size of the statue effects are not recorded.

## Filled encounter holes

Omega Ruby, Alpha Sapphire, Sun, Moon, Ultra Sun and Ultra Moon get encounter rows from Bulbapedia where PokeAPI has none for an area, game and kind of spot. The X and Y pages are read the same way and add no row. PokeAPI's rows stay as they are, so a species it lacks in a spot it does cover is not added. A row ships only when PKHeX's wild file for the game has the species at that location with those levels.

Left out, each counted in the build report:

- DexNav, Island Scan, ally, gift and other special tables, and any row whose rate is no number.
- Pages whose name is no PokeAPI location, and rows of a location split into areas where no heading names one.
- A spot whose tables add up to more than 100, because the labels do not tell them apart.
- Methods with no matching PokeAPI method, such as diving, rustling trees and water splashes.

Omega Ruby and Alpha Sapphire stay `partial`.

## BDSP encounter rows

Solaceon Ruins ships as `wildPlaces` rows with the room as `spot`, because the rooms join to no PokeAPI area. The Backlot ships as `walk` rows with the `backlot-mentioned` and `story-progress-national-dex` conditions. Shellos, Gastrodon and Unown looks are `appearance`.

Brilliant Diamond and Shining Pearl have encounter rows from Bulbapedia's route pages (88 pages that use `Template:Catch/entrybdsp`, read through the MediaWiki API, [ADR 0005](./adr/0005-raw-game-data-sources.md), ticket 127). Both games are `partial` with `wildLevels` `own`: the rows below sit beside the PKHeX wild level index. The source is `community-compiled`, PKHeX is the higher tier.

- A row ships when Bulbapedia and PKHeX agree: the species is in the game's wild file and the row's levels lie inside the file's range for it. A row PKHeX does not back is dropped and counted in the build report (`bdsp:left-out`), with no conflict entry, because PKHeX's range spans every area and cannot say that a level is wrong, only that it is outside the game.
- Shipped: walking and cave rows (`walk`), `surf`, the three rods, Poké Radar (`walk` with `radar-on`) and swarm (`walk` with `swarm-yes`) rows, and the Honey Tree (`honey-tree`). Three morning, day and night rates that differ become one row for each time with a rate above zero. A level list ("22, 24") ships as its lowest to highest level, so `minLevel` and `maxLevel` bound the levels a row can have and a level between the listed ones (23) may not occur in the game.
- Not shipped as encounter rows: the 18 Grand Underground biome caves (they ship as [zone rows](#grand-underground-caves)), gifts, trades, eggs and fossils, rows whose rate is no whole or half percent and the towns with one row (Oreburgh City, Floaroma Town, Snowpoint City), Eterna Condominiums and the Oreburgh Mining Museum, whose rows are all gifts, trades or fossils. Each of these but the caves is counted in the report.
- Places that PokeAPI splits by floor or room ship by the page's own labels (ticket 147): Snowpoint Temple and Oreburgh Mine by the `catch/div` floor label, Maniac Tunnel by the count of different Unown caught, Old Chateau in all nine rooms (PokeAPI holds Gastly in every room of Diamond) and Lake Verity in both Galactic-event areas (the Brilliant Diamond and Shining Pearl page does not split by the event). Oreburgh Mine's page floors are one lower than PokeAPI's: the page's B1F is `oreburgh-mine-1f` and its B2F is `oreburgh-mine-b1f`, checked by level against Diamond and Platinum. The Old Chateau's "Building" method ships as `walk`.
- The Great Marsh's daily Pokémon ship in all six areas as `walk` rows at a rate of 10, each with a `great-marsh-daily-slot-N-of-32` condition (N is the page's "N in 32" chance that the game picks the Pokémon for an area on a given day) and, for the two lists the National Pokédex switches, `story-progress-before-national-dex` or `story-progress-national-dex`. This is how PokeAPI writes Diamond, Pearl and Platinum. The 10 is the rate Bulbapedia's text gives a picked Pokémon, read from that text and not from the table. Two things the page says are not modelled: a picked Pokémon that is already a regular encounter in the area is met at a rate 10 higher, and Marill and Quagsire lose 5 each in an area with a daily pick. The regular rows keep the page's printed rates.
- The Honey Tree's rows ship in the 21 tree areas as `honey-tree` rows (PokeAPI's method) at the page's percent, one set for the normal tree and one for the Munchlax tree. Which of the 21 trees is a Munchlax tree is set per save, so every area holds both sets, and the Munchlax tree's rows carry a new condition, `honey-tree-munchlax`; the normal tree's rows carry none. PokeAPI's `honey-tree-group-a`, `-b` and `-c` are Diamond, Pearl and Platinum's own split of the species and are not used, as the page gives no group. The page's "None" rows, which hold the rest of the 100 percent, are not shipped. Four rows have a half percent (Aipom 5.5 and Cherubi 7.5 in the normal tree, Heracross 3.5 and Wurmple 11.5 in the Munchlax tree). A tree's shipped rates add up to 100 less its "None" row: 90 for the normal tree, 91 for the Munchlax tree. Each tree area holds 15 rows per game.
- A rate is the page's percent as printed, a whole or a half percent. A finer one is not shipped: the only ones on the pages are seven rows at 14.3% in two Grand Underground caves, which ship no rate. Where a page lists a special tile beside the ordinary one (Feebas on Mount Coronet B1F) the two rates sum past 100 and the build's `encounter-rate-sum` warning names the group.
- The Poké Radar and swarm rows carry their condition. Any other note on a row is not read. Bulbapedia's page for a route can change without notice, so a refresh can change rows.

## Wild place rows

Scarlet, Violet, The Teal Mask, The Indigo Disk and Legends: Arceus have `WildPlace` rows ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-species-by-place-for-scarlet-violet-and-the-dlc-ticket-113), [schema](./schema/wild-place.md)). They are species by place, not encounters, and the games' `encounterCoverage.status` is unchanged.

- 11,813 rows for 661 formes: 8,173 `wild`, 2,489 `fixed`, 554 `tera`, 368 `distortion` and 229 `mass-outbreak`. Scarlet has 2,842 rows, Violet 2,865, The Teal Mask 1,506 and 1,517, The Indigo Disk 668 each and Legends: Arceus 1,747.
- Read: 75 area pages of Serebii's Pokéarth maps, 51 Bulbapedia pages for Paldea, Kitakami and the Terarium, 82 of the 83 Bulbapedia pages for Hisui (Galaxy Hall lists gifts only) and PKHeX's fixed spawn file, which has fixed spawns and wild Tera battles and confirms 1,192 of the 1,238 on Serebii's pages at the same place and level. 1,621 `wild` rows come from Serebii alone and have no level.
- A row has a location and no method, rate or condition. Rows from Serebii alone have a level only for a `fixed` spawn or a `tera` battle. Rows from Bulbapedia spawn tables have level ranges, times, weather, terrain or weights; a weight is not a percentage.
- A `wild` row with levels replaces Serebii's row for the same game, place and forme, which has none. A Serebii row for a game the spawn table leaves out stays.
- A Paldea page has one table for each biome or cave of the place. The row does not name it, so a forme can have several rows for one place that differ only in weight or level.
- A fixed spawn that the page shows at two levels (Kitakami's early and post-game sets) has two rows, and the page does not say which is which. A PKHeX spawn that can be met on both sides of a border has a row for each place. PKHeX has 37 fixed spawns at two location numbers that join to no place. Those are left out, and so are four Minior fixed by core colour.
- An alpha Pokémon of Legends: Arceus that is not `fixedAlpha` appears only after the player has calmed the area's noble. The pages also mark some Pokémon that may appear only near an area's border. Neither is a field.
- A row has no gender. The pages list female Hippowdon and Pyroar apart from the male, and they give rows of the one forme.
- Of the 43 Bulbapedia pages with Z-A zone rows, only the 20 wild zone pages are read.
- Not shipped: the Mega Dimension hyperspace lists (levels only), Saison Canal and other Z-A pages that are not wild zones, gift and mission-only rows, Paldea special rows, herd groups and the Research Station story battles. No encounter rate exists for Legends: Arceus, Z-A or Paldea.
- The page does not split a wild list by version. The map's own Scarlet-only and Violet-only layers do, and 19 (Paldea) or 2 (Kitakami and Terarium) national numbers of each version are exclusive there. A Pokémon in no such layer has a row for both games of the map, which may over-state a place where only one version has it.
- A forme with no row is not thereby absent from a place. The lists are one site's reading of the games. PKHeX's Paldea wild file is the higher tier: 13 formes the pages list as wild at a place and the file lacks (Cacturne, Dragonite, Haxorus, Hippowdon, Magnezone, Malamar, Sandaconda, Snorlax, Spiritomb, Swanna, Toxapex, Tsareena and Vikavolt) have no `wild` row there. The file has no static encounters, so `fixed` and `tera` rows are not checked against it.
- Looks (Deerling and Sawsbuck seasons, Shellos and Gastrodon seas, Flabébé, Floette and Florges colours, Burmy cloaks, Unown letters) are one forme in pkdex. A row from a spawn table or PKHeX names the look in `appearance` unless it is the default one, and a Serebii row does not. The Meteor Form colours of Minior and Scatterbug and Spewpa patterns look the same and give one row. Vivillon's Fancy Pattern has its own forme. It and the Antique, Artisan and Masterpiece teas differ from their species in looks alone, so their learnsets are the species', marked as borrowed.
- Combee's alpha level on four Hisui pages is a misprint ("32-25"), so those rows have no alpha level.
- The Great Crater of Paldea, Zero Gate, Research Stations 1 to 4, Blueberry Academy, Colonnade Hollow, Crevasse Passage and Secret Hollow are locations of pkdex's own with no areas. Colonnade Hollow's name rests on Bulbapedia alone: it is not in the game's numbered list of place names, and by that page it is in West Province (Area Two). The Great Crater's list is its page's table of fixed encounters and is incomplete; Zero Gate has no encounters. Trainers, items, Gimmighoul and raid dens on the pages are not read.

## Old names, bag pockets and presence

Older names and the bag pocket of each generation come from Bulbapedia's move, ability and item pages, listed in `tables/entity-pages.json` ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-30-older-names-and-bag-pockets-from-bulbapedia)).

- A move or ability page is listed only where a one-time scan found an older name. A name Bulbapedia added after the scan is not read.
- A spelling dated by something other than a generation or a main game, such as a spin-off series, is not read.
- `get` takes an old name only where it names one record and is not a current ID.
- An item with no Bulbapedia page listed, such as a Dynamax Crystal, a species candy or a TM, keeps today's `pocket` in every generation. That is not a checked value.
- Colosseum, XD, Let's Go, the Legends games and Champions have bags of their own, so `pocket` is `no-source` there.
- The National Pokédex lists Generations 1 to 6 and Brilliant Diamond and Shining Pearl, although the name "National Pokédex" dates from Generation 3. Colosseum and XD have no Pokédex, and no source gives one for Champions.
- In Champions, an `absent` ability means no Pokémon can have it, per Pokémon Showdown. A Champions update can change that.

## Rules with no field (batch E)

These rules explain gaps that stay `no-source` or have no field. They are rules read by hand from the pages named, not data pkdex ships, and each page is one source with no higher-tier check unless said ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-history-champions-and-rules-batch-e), [ticket 109](../.plan/maps/all-generations/tickets/109-batch-e-history-champions-rules.md)).

- Generations 1 and 2, stat experience (Smogon's "All About Stats, Training, and Breeding in RBY / GSC", https://www.smogon.com/ingame/guides/rby_gsc_stats). These games have no effort yield per species. Defeating a Pokémon adds its base stats to the winner's stat experience, stat by stat (Special takes the defeated species' Special Attack in Generation 2), with a cap of 65535 per stat. The stat bonus is `floor((sqrt(statExp - 1) + 1) / 4)` and is added in the stat formula (`floor(((base + DV) * 2 + bonus) * level / 100) + 5`, or `+ level + 10` for HP). Vitamins add 2560 up to 25600, and Pokérus doubles the gain in Generation 2. So the yield of a species is its base stats, and a per-species yield field for Red, Blue, Yellow, Gold, Silver and Crystal stays `no-source` ([mechanics](./schema/version-group.md) says `effortYield` is `not-in-sources` there).
- Legends: Arceus, effort levels. The rules ship as a record, `dex.effortLevels`; the stat formula and what the record leaves out are in [Effort level rules](#effort-level-rules). Serebii's effort level page, read by hand for this batch, said three things that Bulbapedia and PKHeX do not: that IVs do not affect stats, that an effort level adds a fixed amount from 0 to 25, and that the IV bands overlap at 20. All three were wrong and are not repeated. `evYield` for Legends: Arceus is not `did-not-exist` ([ticket 138](../.plan/maps/all-generations/tickets/138-arceus-evyield-did-not-exist.md)): see [Effort level rules](#effort-level-rules).
- Let's Go, awakening values (Serebii, https://www.serebii.net/letsgopikachueevee/stats.shtml and `candy.shtml`). Effort values are gone. Each awakening value (AV) is one stat point at any level, up to 200 per stat. Candy raises AVs: regular candy up to 50 AVs (level 1 and above), L candy up to 100 (level 30 and above), XL candy up to 200 (level 60 and above), and species candy up to 200 at any level. A Pokémon's happiness adds up to 10% to its stats in ten steps, starting at happiness 26 and rising by about 25.5 per step. Awakening values belong to the individual Pokémon, so there is no per-species field, and `evYield` for Let's Go stays `no-source`.
- Japanese Blue (`blue-japan`) and `@pkmn/mods` `gen1jpn` (0.11.2, read again). The mod's own description is "Generation 1 with Japanese battle mechanics" and its Substitute hint says "In the Japanese versions of Gen 1". It does not name Red, Green or Blue, and it does not separate them. It holds two move overrides (Blizzard's freeze chance 30%, Swift's accuracy 100) and code (Substitute against draining and status moves, an invulnerability rule, a rule set for the 1997 Nintendo Cup), and no species, ability, item or learnset table (its formats are Generation 1 formats). pkdex reads the two move values for `red-green-japan` only, as ticket 004 decided, and Blizzard's `effect` text still says 10% there because the mod carries no text. `blue-japan` takes the Generation 1 values, so Japanese Blue's Blizzard and Swift are unverified rather than known to match Red and Green. The mod's code is not read.
- Champions, moves and PP (tickets 117 and 118, [ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-12-pokémon-champions-pp-and-abilities-from-serebii-tickets-117-and-118)). Champions PP is Serebii's usable moves page (`community-compiled`), which equals the `@pkmn` Champions mod's own PP rule (cut a base PP above 20 to 20, then 5, 10, 15 and 20 become 8, 12, 16 and 20) on all 520 listed moves. 427 of the 525 Champions roster moves have a `history.champions.pp` overlay; the five roster moves the page does not list (Forest's Curse, King's Shield, Power Shift, Soft-Boiled, Spore) take the rule's value. Crush Grip (120) and Hard Press (100) have a fixed power on the page and none in the shipped data, which stays (two entries in `exceptions/history-conflicts.json`).
- Champions, abilities and items. Both sources that can be read agree on the count: Serebii's 254 species pages list 228 distinct abilities, the `@pkmn` mod's carriers are the same 228, and each species has the same set in both (254 of 254). That is neither the 315 of op.gg nor the 215 of dittobase, which may not be read. Since then, 89 abilities that the `@pkmn` Champions mod marks `Unobtainable` read `absent` (see [Old names, bag pockets and presence](#old-names-bag-pockets-and-presence)), and `simple` stays `unknown`. Serebii's Champions item page prices items in Victory Points, which has no field; the two `item.price` markers of Champions are TM01 and TM02, which the page does not list.
- veekun's move and ability changelogs equal PokeAPI's tables (196 of 197 move rows identical, the other is a wrong PP of Mind Reader, and 52 of 52 ability rows identical), so they add nothing. An ability changelog row is an ability and the version group it changed in, with the change as prose, so there is no value to fill. Carrying "changed in this group" as a bare fact would be a new field, and none was added.

## Stat and battle rule gaps

`stat-rules.json` and `battle-rules.json` ([stat rules](./schema/stat-rules.md), [battle rules](./schema/battle-rules.md)) hold numbers read by hand. A statement about a generation covers its main games, so a side game or a Legends game has a value only where a source names it. A `no-source` marker, or no row, means no source read states the number. Neither file states the order of the steps in a damage formula.

- Stats and training: effort value caps in Colosseum, XD and Legends: Z-A, training item amounts in Legends: Z-A, hyper training in Legends: Z-A and Let's Go, and vitamins and Pokérus in Colosseum and XD. What vitamins do at the 510 total is not stated.
- Damage: no formula for Colosseum, XD, Let's Go or Champions.
- Stages and critical hits: none for Colosseum, XD, Legends: Z-A or Champions, no Let's Go stages and no critical hit chance in Legends: Arceus.
- Experience: no formula for Colosseum, XD, Let's Go, Legends or Champions.
- Catching: no ball values for Colosseum, XD, Let's Go beyond its formula, Legends: Z-A or Champions.
- Friendship: the amounts of Legends: Arceus, the level-up gain at high friendship in Legends: Z-A, Champions beyond level-up, and the gains from Pokémon Refresh's Colorful Shake, Sword and Shield camping and curry, and Scarlet and Violet picnics, and from the Juice Shoppe's Colorful Shake in X and Y. The Generation 2 shake probability table is not transcribed.
- Sources that differ: pret decides where it has the game. Generation 2 sandstorm damage is 1/8 of maximum HP (pokecrystal), where Bulbapedia says 1/16. For Let's Go, PKHeX's rounding of stats and CP ships.

## Effort level rules

`effort-levels.json` holds the effort level rules of Legends: Arceus ([schema](./schema/effort-level-rules.md)): the starting level by IV, the Grit items and the stat multiplier of each level. In Legends: Arceus a stat's bonus comes from an effort level from 0 to 10, not from effort values. The game still adds effort values after a battle (Bulbapedia's Effort values page: they cannot be viewed, have no effect on the game's stats, and HOME keeps them), so `forme.evYield` is not `did-not-exist` there. Sources: Bulbapedia's Effort level and Grit pages, read through its API as `community-compiled` ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-bulbapedia-through-its-api-for-gaps-nothing-else-fills)), and PKHeX's `IGanbaru.cs` at the pinned commit, which is `game-data`.

- Cross-checks. The multiplier of each level, the IV thresholds of the starting level (31 gives 3, 26 to 30 gives 2, 20 to 25 gives 1, below 20 gives 0) and the highest level (10) are the same on both sources, and the build fails if they differ. The Grit bands (Grit Dust 0 to 2, Grit Gravel 3 to 5, Grit Pebble 6 to 8, Grit Rock 9, where a use adds one level) are on Bulbapedia only: PKHeX holds no item band. The Effort level page and the Grit page state the same bands, and the build checks that, but they are one wiki and not a higher tier.
- The stat formula has no field. For each stat the game computes the usual stat first (HP as `floor((level / 100 + 1) * base + level)`, any other stat as `floor((level / 50 + 1) * base / 1.5)` with the nature applied) and then adds an effort level bonus to it: `round((sqrt(base) * multiplier + level) / 2.5)`, rounded half up, where `multiplier` is the entry of the record at the stat's effort level. The bonus is added to HP and to every other stat, after the nature. The Pokémon's IVs act only through the starting level, and a stat that is hyper trained counts as IV 31. Bulbapedia and PKHeX (`PA8.GetGanbaruStat`, `GetStatHp` and `GetStat` in `PA8.cs` at the pinned commit) give the same formula. That was checked by hand when the record was added (the lines read and the pinned file hashes are in `.plan/maps/all-generations/assets/124-pkhex-effort-formula-check.md`): the build reads only `IGanbaru.cs` of PKHeX, not `PA8.cs`, and the extractor guards only the page's effort level bonus fraction and its `+ ELB` term, and fails if either changes. The base formulas are not guarded. pkdex ships base stats and no calculated stats.
- A stat's level is its starting level plus the Grit items used on it, up to 10. There is no per-species effort data, and the record has no state of a Pokémon: which level a stat has is the player's.
- How Grit items are obtained and what they cost are not in the record. The materials that wild Pokémon drop are in the wild held items section.
- No other game has effort levels. The other games keep their own training values (effort values, the stat experience of Generations 1 and 2, the awakening values of Let's Go), described above, and `evYield` for Legends: Arceus holds PKHeX's table yield for each forme the build maps to a table row that has one (279 formes in the pinned extract, 117 of them different from Sword and Shield's row, such as Kleavor and the Hisuian formes). The table has a yield on 318 rows, more than the 279 formes mapped to one. A forme with no mapped row stays `no-source`: that is a gap in the mapping, not a sign the game gives no yield. PokeAPI's yield does not fill it, because PokeAPI holds no Arceus yields and several differ from the game's table; each difference is in `exceptions/history-conflicts.json`, and the table wins. The mechanics table says `effortYield` is `present` for the group because Bulbapedia's Effort values page says the game still adds effort values after a battle. The build reads that sentence (check `mechanics:arceus-effort-values`) and fails once the page no longer says it. PKHeX's table alone cannot show it: the Let's Go table yields on every species row, though that game has no effort values ([ticket 148](../.plan/maps/all-generations/tickets/148-arceus-effort-yield-present.md), [ticket 155](../.plan/maps/all-generations/tickets/155-arceus-effort-yield-page-check.md)).

## Status condition rules with no field

`status-conditions.json` holds 14 statuses ([schema](./schema/status-condition.md)). The rules are read by hand from Bulbapedia (`community-compiled`, revisions listed in `scripts/build/statusRules.ts`), and pret decides full paralysis in Generations 1 and 2 and sleep and thaw in Generation 2. `@pkmn/sim` holds these numbers inside functions and was read by hand as a check, so no value is cross-checked by the build. A field with a `no-source` marker is one the game has and no source states.

**Coverage**

- A statement about a generation covers its main games, which include Brilliant Diamond and Shining Pearl. A group that no rule of a status names is not sourced: Let's Go, Colosseum and XD have no rules, and Champions has only freeze, paralysis and sleep.
- Legends: Arceus: paralysis and bad poison numbers, turn counts, the drowsy fail chance, the size of the obscured effect and of the snow effect are not sourced. Stat boosts and drops and "stance swap" are not statuses here.
- Legends: Z-A: status durations and damage rates are not sourced.
- The capture bonus of a status in Generations 6 to 9 is not sourced.
- Yawn's drowsiness is not the `drowsy` record. It is a volatile state that puts the target to sleep at the end of the next turn.
- The `damageTaken` of 1.33 for drowsy and fixated is the page's figure, not a rounded game constant.
- Burn does not halve Facade's damage from Generation 6. No field holds the exception.

**Conflicts**

| Value | Ships | The other value |
| --- | --- | --- |
| Full paralysis, Generations 1 and 2 | 63 of 256 (pret) | 25% (Bulbapedia) |
| Sleep, Generation 2 | 1 to 6 turns unable to act (pret) | a counter up to 8 (Bulbapedia) |
| Thaw, Generation 2 | 25 of 256 (pret, and Bulbapedia's Freeze page) | 10% (Bulbapedia's Status condition page) |
| Frostbite damage | 1/12 (the Status condition page) | 1/16 (Bulbapedia's Freeze page) |

**Cures and reversions**

- `Move.cures` lists only the moves the pages read name. Jungle Healing, Lunar Blessing, Take Heart, Purify and item cures were not read.
- `Forme.revertsOn` is on Shaymin's Sky Forme. No source was found for Legends: Z-A.
- Rest's sleep length has no field.

## Simulator values

Some move, type, species and item fields come from Pokémon Showdown's data, read through the pinned `@pkmn` packages.

- Only plain values ship. Power and accuracy formulas, effect handlers, the bodies of rules, the team validator, tag filters and engine order numbers are code, or mean nothing without it. Nothing in pkdex judges whether a team is legal.
- `turns` and `effectTurns` are base lengths. Items and abilities that extend an effect do so in code. A length that Showdown works out in code is left out, and an effect with no stated length, such as Spikes, has no `turns`.
- `effectTurns` is the simulator's own count, so it can include the turn the move is used.
- A type with no status in `immuneTo` in Generations 1 and 2 is not proof that it can get the status: Showdown keeps some old rules in code.
- Showdown's chart does not describe the status rules of Legends: Arceus and Legends: Z-A, so `immuneTo` is `no-source` there, except that Ice types list `frostbite` in Legends: Arceus. That list states no other immunity either way.
- `hiddenPower` gives one IV spread and one DV spread for each type, not the only one.

## Species and item facts

- `Forme.eventOnly`, `events` and `simulatorEncounters` are the simulator's labels and lists. An encounter names no game.
- `Forme.cannotDynamax`, `Forme.mother`, `Item.boosts` and `Item.ignoresKlutz` come from the simulator's current games and have no history.
- `habitat` is FireRed and LeafGreen's grouping, so later species have none.
- `pokeathlon` is HeartGold and SoulSilver's, so only formes of Generations 1 to 4 have it. Castform's weather formes and Cherrim (Sunshine) have none.
- The seven appearances of Minior (Meteor) are all named `Meteor Form`, as PokeAPI names them. Only their IDs tell the colours apart.
- `switchableAppearances` is pkdex's own list. PokeAPI's flag leaves out Koraidon and Miraidon, and flags species that change formes, not looks.
- The Fling powers filled from PokeAPI were not checked against a game.

## Pokémon Conquest

- The 60 abilities only Conquest has carry a name and no description.
- Conquest data names no game version and has no history.
- PokeAPI names an `energy` stat and holds no value for it, so it is left out.

## Learn records and legality

Each learn record states one way that a source says a forme gets one move in a version group. pkdex does not judge whether a Pokémon is legal. It does not promise that:

- a move with no record is impossible, because sources have gaps
- two moves can be had together, such as two egg moves
- a move survives a transfer to a later game
- a record was checked in each game of its group, because some sources name only a generation

Moves that come together are recorded only on event distributions, one-time Pokémon, Pokéwalker course rows and the Shadow Pokémon of Colosseum and XD. To check a whole team, use `TeamValidator` in `@pkmn/sim`.

The `dream-world`, `pokewalker` and `alpha` methods are moves a Pokémon arrives with when it is obtained that way. It cannot be taught them by that method later.

- Most such rows repeat a move the forme has by another method in the same group. Remove the repeats if you want distinct moves.
- `dream-world` rows come from `@pkmn/dex`, which names the generation only. They are on both `black-white` and `black-2-white-2`, and the source does not confirm either game by itself.
- A row is on the forme the source names. An evolved forme does not get its earlier stage's rows, and `includePrevoEggMoves` does not carry them.
- `pokewalker` rows come from PKHeX. The four moves, level and gender of one Pokéwalker slot are on the `WildZone` rows of kind `pokewalker-course`. The chance and step count of a slot are missing.
- `alpha` rows come from PKHeX and are only in Legends: Z-A. No alpha move was found for Legends: Arceus. That means not found, not that none exists.
- Battle Bond Greninja and Ash-Greninja have no `alpha` row: the table row of Battle Bond Greninja is not mapped to a forme.
- The table row of Mega Raichu Y holds no alpha move. It borrows Raichu's learnset, so it shows Raichu's `alpha` row.

There is no `transfer` method. Where a forme has a learnset in `sun-moon` or `ultra-sun-ultra-moon`, also read its own learnsets in the Generation 1 and 2 groups. Where it has one in `sword-shield`, also read its Let's Go learnset. Skip borrowed learnsets and battle-only formes. The result is close to the transfer marks of `@pkmn` and does not prove that a move can be transferred. The differences:

- Marked by `@pkmn`, but not in the shipped older learnset: Dratini with Extreme Speed, Chansey with Celebrate (Virtual Console), starter Pikachu with Pika Papow and starter Eevee with Veevee Volley (Let's Go).
- In the shipped older learnset, but not marked as Virtual Console: 105 pairs. 94 are Flamethrower, Ice Beam or Thunderbolt. The others are Charm on Bulbasaur, Oddish and Snorlax, Aurora Beam, Barrier and Supersonic on Staryu, Surf on Pikachu, Horn Attack on Piloswine, Conversion 2 on Porygon, Tackle on Porygon2 and Lovely Kiss on Smoochum.
- 43 of the 173 formes with a Let's Go mark have no learnset in `sword-shield`, so for them the mark describes no game pkdex ships.

`gen9predlc`, `gen9dlc1` and `gen8dlc1` exist in `@pkmn/mods` and were declined: a patched game has one value, its final patch, and these states are simulator reconstructions with no source saying which game patch each one matches.

## Contest and Berry values

- The effect sentences of Omega Ruby and Alpha Sapphire's Contest Spectaculars are the games' own text (ADR 0008). The Super Contest Show effects of Brilliant Diamond and Shining Pearl have pkdex's own `label` in place of a sentence: no source of the game's text was found.
- A Berry with no PokeAPI size or firmness omits the field.
- `no-source` markers inside a game that has a row: the Brilliant Diamond and Shining Pearl `hours`, `yield`, `flavors` and `smoothness` of Kee and Maranga, and the Dream World yields of Bluk and Nanab. Bulbapedia's and Serebii's pages for all four Berries were checked and neither gives the value.
- Berry flavors and smoothness in Generations 5, 6 and 7 have no source. None was found for Colosseum, XD, Let's Go, Legends: Arceus, or Scarlet and Violet. The sources checked for these and the other gaps are listed in [ticket 017's findings](../.plan/maps/restore-omitted-data/assets/017-later-contest-berry-values.md).
- Berry growth does not exist in FireRed, LeafGreen, Let's Go, Sword, Shield, Scarlet, Violet or Legends: Z-A, so they have no growth row. Legends: Arceus has farm harvests instead.
- These rest on Bulbapedia alone: the values of X and Y, Omega Ruby and Alpha Sapphire, Generation 7, and Brilliant Diamond and Shining Pearl (contests included), Dream World yields, Sword and Shield flavors and curry rarity, e-Reader Berries and farm harvests.
- The games' own sentences for the Super Contest Show effects were not found, only Bulbapedia's wording, which is not shipped.
- `berry` on the Hopo Berry has no growth or taste value.
- The build checks Generation 3 and 4 Berry values against pokeemerald and pokeplatinum, and contest type and effect against the same two. It fails on any difference; there is none today. pokefirered holds no Berry stat table.

## pret disassembly data

Gold, Silver, Crystal, Emerald, FireRed and LeafGreen (and Red and Blue) read the base data of pret's pokered, pokegold, pokecrystal, pokeemerald and pokefirered (no licence file, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)). The build reads the assembly and C data tables into numbers and keeps no name or text. pokeyellow, pokeruby and pokesapphire are not read, so Yellow and Ruby and Sapphire take PKHeX only, and Red/Green (Japan) and Blue (Japan) have no disassembly at all.

The tables repeat what the PKHeX personal tables hold for the same game, and the build compares every shared value with them (types, base stats, catch rate, base experience, growth rate, gender ratio, hatch cycles, egg groups, friendship, effort yield and ability slots) and fails on a disagreement that `exceptions/history-conflicts.json` does not record. There is none today. What pret adds that no other source has:

- Generation 2's wild held items, for Gold, Silver and Crystal: PokeAPI has no rows for them. Each species has two item slots. The engine holds nothing 75% of the time, Item 1 23% and Item 2 2% (25% when both slots hold one item). Snorlax, Ho-Oh and Lugia hold Item 1 in their one-off battles whatever the roll, so their rows show the general chance. Mewtwo's Berserk Gene row is from the base data, and Mewtwo cannot be met in the wild in these games. Gold and Silver read one table, as pokegold builds both from it.
- Generation 2's base friendship: the engine gives every new Pokémon the same constant (70), so `baseFriendship` for Gold and Silver and for Crystal is 70. The base data's two unlabelled bytes are not friendship (they hold 100 and 5 for every species) and are not read.

Generation 3's wild held items are compared with PokeAPI's rows for Emerald, FireRed and LeafGreen and agree in every row. They are not read as values.

What stays a `no-source` marker, and why:

- Gold, Silver and Crystal base data hold no effort yield: those games use stat experience, which the defeated species' base stats give by rule and no table holds. The same is true of Red and Blue.
- The Deoxys row of Emerald, FireRed and LeafGreen holds the Normal forme's stats while the cartridge uses another forme, so it is not read (the PKHeX map treats its row the same way).
- Anything a table does not hold: Generation 1 has no gender, friendship, hatch cycles or egg groups, and Generation 2's height and weight are in imperial units in the English games and are not read.
- Item prices. The five repositories hold a price table (`prices.asm`, `attributes.asm`, `items.h`, `items.json`), and none is read. The tables give an item's base price, and `price.buy` means the price in a shop, absent where no shop sells the item. PokeAPI's buy prices equal the tables' on 25 of 25 rows, but 23 items PokeAPI marks as not sold (Premier Ball, TM01 in four of the games, the apricorn balls and others) have a nonzero table price, so filling `buy` from the tables would price items no shop sells. A sold-or-not rule needs the shop tables as well ([ticket 110](../.plan/maps/all-generations/tickets/110-pret-item-prices.md)). Generation 2's tables hold `$9999` on 38 entries for items the game never sells.

## Poké Pelago and Pokémon Refresh

- A line ships only where Serebii has the same words. No allowed second source quotes the affection battle lines, so `affection-messages` holds no message text; the build report lists each one left out.
- Where on the body a Pokémon's petting effect is, the favored and disfavored petting spots, and the games of each effect and high five are not known.
- Which moves and weather call for each care tool, the chance that a Pokémon needs grooming, and which species can be combed or skip the dryer are not known.
- The Isle Aphun path items have a rarity order and no percentages. `boxPokemon` is a range, not split by phase.
- Isle Evelup drink names and descriptions, other than the Level Boost Drink's, are not shipped.
- Mohn's lines are not shipped. They are character dialogue.

## Pokémon-Amie

- Not known: the faces Making Faces asks for, which species eat a puff in two, three or five bites, which species fill both screens, the affection a visitor group needs for each gift set, the chance of each gift, and visitor stay chances (only approximations from observation exist).
- Not known: the enjoyment change when petting below 20 enjoyment (16 on a favored spot), what counts as winning a minigame, how Tile Puzzle picks partners on a tie, the Berries of unlimited Berry Picker, its rotation and waiting times after 110 Berries, and Head It's falling speeds.
- Unlimited Tile Puzzle's 4-star reward lists Deluxe Mint twice, which may be a typo for Deluxe Mocha. No second source lists the reward, so the list ships as the page has it.
- Fifteen Décor names are spelled another way by the second source, and the rating titles have no second source. The build report lists them. Reward lists and points per action have one source.

## Cooking data

- A description ships only where Serebii has the same words. The rest are listed in the build report. Donut Flavor Power and kind descriptions have no second source and do not ship.
- Serebii gives a base experience for three taste ratings only, and how level changes the amount is not known. How cooking decides the rating is not known.
- Aprijuice taste messages do not ship, because no second source has them.
- The exact odds of Pokéblocks + are not known, only their order.
- Poffin smoothness bonuses by friendship in the remakes are not known. The smoothness floor and the Foul Poffin rule for four negative flavors ship for Platinum only, because Diamond, Pearl and the remakes were not checked.
- How Poffin stirring sparkles and the number of players turn into a smoothness bonus is not shipped, only its range.
- Ten cells of the table of Pokéblocks made with NPCs are not given by the shipped rules, mostly for e-Reader Berries. They ship as `npcResults`.
- The curry gift chance of other Trainers' Pokémon follows sociability, with no numbers.
- Bulbapedia marks the Egg Power details as incomplete.
- How a donut's powers are picked beyond Serebii's budget rules is not known.

## Restaurant, café and stall food

- A dish's description ships only where Serebii has the same words. Nine dishes have none, and the build report lists them.
- No source gives the level of the Teensy Power of a Quesadilla, so it is a `no-source` marker. The levels of Lemon Soda, Cinnamon Churro and Grape Shaved Ice are Serebii's.
- Where Serebii's Meal Powers differ (Mustard Rice Ball, Alfajores, Klawf al Ajillo and Quesadilla) or its price does (Sparkling Water at Café Gallant, 250), Bulbapedia's ships. So does Bulbapedia's way into the X and Y Sushi High Roller, style 90 where Serebii names a Looker quest.
- Café menus are Bulbapedia's. Serebii also lists Moomoo Milk, Fresh Water and Sparkling Water at the three Nouveau Cafés, and lacks Café Kizuna's two waters. `Dabutante Blend` and `Clamperl Grey Tea` are spelled as Bulbapedia has them, where Serebii writes Debutante and Gray.
- How much friendship a café drink of Legends: Z-A gives is not known, and neither is how the ready-made juice of the day is picked.
- Berry colors at the Juice Shoppe differ from the Pokéblock colors of the same Berries. Both ship as their pages have them.
- How many pieces a sandwich ingredient puts on the bread, and how many fit, do not ship.
- Where in a town a branch stands does not ship.
- No source gives the odds of a Battle Café reward, the Food Court's Berry, the Battle Buffet's dishes, its starting servings or the Trainer at each dish.
- The Battle Buffet's score tiers rest on Bulbapedia alone.
- No second source has the buffet's nine dish names, its five serving lines or its eight satisfaction lines. Each name is a marker that quotes Bulbapedia's spelling, and the lines are left out.
- Serebii's Galar town pages list fewer Battle Café rewards than Bulbapedia; Bulbapedia's lists ship.

## Side-game inferred fields

A side game is a version group whose values the main data for its generation does not describe. Where no source gives such a group its own value for a history field, the value is inferred from the group's generation, so it may not match the game. The table lists, per side game, the fields a source of the group supplies (the keys of the group's `granularity` map in [version-groups.json](./schema/version-group.md)), and the other fields, whose values are inferred from the generation. The last column names the fields among those where at least one record holds a [missing marker](./schema/overlay.md) for the group, or where no source covers the presence kind. Such a field is inferred only for the records that carry no marker: the marker says no value exists or no source has one, so it is not a generation value. Mega Dimension, a DLC group of Legends: Z-A, follows the same rule.

<!-- generated:begin side-game-fields -->
| Side game | Fields from its own source | Fields inferred from the generation | Of those, fields a record marks missing or no source covers |
|---|---|---|---|
| `colosseum` | `forme.baseExperience`, `item.price`, `move.hpCut`, `move.power`, `presence.moves`, `species.baseFriendship`, `species.catchRate` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.baseStats`, `forme.evYield`, `forme.height`, `forme.hiddenAbilityUnreleased`, `forme.types`, `forme.weight`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.cooldown`, `move.critRatio`, `move.drain`, `move.duration`, `move.effect`, `move.executionFrames`, `move.flags`, `move.heal`, `move.multihit`, `move.ohko`, `move.plusMove`, `move.pp`, `move.priority`, `move.range`, `move.recoil`, `move.rogueMega`, `move.shortEffect`, `move.statChanges`, `move.styles`, `move.target`, `move.type`, `move.windUpFrames`, `presence.abilities`, `presence.formes`, `presence.items`, `species.eggGroups`, `species.genderRatio`, `species.growthRate`, `species.hatchCycles`, `type.damageTaken` | `forme.abilities`, `forme.hiddenAbilityUnreleased`, `item.fling`, `move.effect`, `move.shortEffect`, `presence.formes`, `presence.items`, `species.eggGroups`, `type.damageTaken` |
| `xd` | `forme.abilities`, `forme.baseExperience`, `forme.baseStats`, `forme.types`, `item.price`, `move.accuracy`, `move.ailments`, `move.critRatio`, `move.flags`, `move.hpCut`, `move.power`, `move.pp`, `move.priority`, `move.statChanges`, `move.type`, `presence.moves`, `species.baseFriendship`, `species.catchRate`, `species.genderRatio`, `species.growthRate` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.evYield`, `forme.height`, `forme.hiddenAbilityUnreleased`, `forme.weight`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.category`, `move.cooldown`, `move.drain`, `move.duration`, `move.effect`, `move.executionFrames`, `move.heal`, `move.multihit`, `move.ohko`, `move.plusMove`, `move.range`, `move.recoil`, `move.rogueMega`, `move.shortEffect`, `move.styles`, `move.target`, `move.windUpFrames`, `presence.abilities`, `presence.formes`, `presence.items`, `species.eggGroups`, `species.hatchCycles`, `type.damageTaken` | `forme.hiddenAbilityUnreleased`, `item.fling`, `presence.formes`, `presence.items`, `species.eggGroups`, `type.damageTaken` |
| `lets-go-pikachu-lets-go-eevee` | `forme.baseExperience`, `forme.baseStats`, `forme.evYield`, `forme.height`, `forme.types`, `forme.weight`, `item.price`, `move.effect`, `move.flags`, `move.power`, `move.pp`, `move.priority`, `move.shortEffect`, `presence.abilities`, `presence.formes`, `presence.moves`, `species.baseFriendship`, `species.catchRate`, `species.eggGroups`, `species.genderRatio`, `species.growthRate`, `species.hatchCycles` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.hiddenAbilityUnreleased`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.cooldown`, `move.critRatio`, `move.drain`, `move.duration`, `move.executionFrames`, `move.heal`, `move.hpCut`, `move.multihit`, `move.ohko`, `move.plusMove`, `move.range`, `move.recoil`, `move.rogueMega`, `move.statChanges`, `move.styles`, `move.target`, `move.type`, `move.windUpFrames`, `presence.items`, `type.damageTaken` | `forme.abilities`, `forme.hiddenAbilityUnreleased`, `item.fling`, `presence.items` |
| `brilliant-diamond-shining-pearl` | `forme.abilities`, `forme.baseExperience`, `forme.baseStats`, `forme.evYield`, `forme.height`, `forme.types`, `forme.weight`, `item.price`, `move.flags`, `presence.abilities`, `presence.formes`, `presence.items`, `presence.moves`, `species.baseFriendship`, `species.catchRate`, `species.eggGroups`, `species.genderRatio`, `species.growthRate`, `species.hatchCycles` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.hiddenAbilityUnreleased`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.cooldown`, `move.critRatio`, `move.drain`, `move.duration`, `move.effect`, `move.executionFrames`, `move.heal`, `move.hpCut`, `move.multihit`, `move.ohko`, `move.plusMove`, `move.power`, `move.pp`, `move.priority`, `move.range`, `move.recoil`, `move.rogueMega`, `move.shortEffect`, `move.statChanges`, `move.styles`, `move.target`, `move.type`, `move.windUpFrames`, `type.damageTaken` | `item.effect`, `item.shortEffect` |
| `legends-arceus` | `forme.abilities`, `forme.baseExperience`, `forme.baseStats`, `forme.evYield`, `forme.height`, `forme.types`, `forme.weight`, `item.price`, `move.accuracy`, `move.ailments`, `move.critRatio`, `move.drain`, `move.heal`, `move.hpCut`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.recoil`, `move.statChanges`, `move.styles`, `presence.formes`, `presence.moves`, `species.baseFriendship`, `species.catchRate`, `species.eggGroups`, `species.genderRatio`, `species.growthRate`, `species.hatchCycles` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.hiddenAbilityUnreleased`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.category`, `move.cooldown`, `move.duration`, `move.effect`, `move.executionFrames`, `move.flags`, `move.plusMove`, `move.priority`, `move.range`, `move.rogueMega`, `move.shortEffect`, `move.target`, `move.type`, `move.windUpFrames`, `presence.abilities`, `presence.items`, `type.damageTaken` | `forme.hiddenAbilityUnreleased`, `item.effect`, `item.fling`, `item.shortEffect`, `move.effect`, `move.shortEffect`, `presence.abilities` |
| `legends-za` | `forme.abilities`, `forme.baseExperience`, `forme.baseStats`, `forme.evYield`, `forme.types`, `item.price`, `move.cooldown`, `move.critRatio`, `move.drain`, `move.duration`, `move.executionFrames`, `move.heal`, `move.hpCut`, `move.plusMove`, `move.power`, `move.range`, `move.recoil`, `move.rogueMega`, `move.type`, `move.windUpFrames`, `presence.formes`, `presence.moves`, `species.baseFriendship`, `species.catchRate`, `species.eggGroups` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.height`, `forme.hiddenAbilityUnreleased`, `forme.weight`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.effect`, `move.flags`, `move.multihit`, `move.ohko`, `move.pp`, `move.priority`, `move.shortEffect`, `move.statChanges`, `move.styles`, `move.target`, `presence.abilities`, `presence.items`, `species.genderRatio`, `species.growthRate`, `species.hatchCycles`, `type.damageTaken` | `forme.hiddenAbilityUnreleased`, `item.fling`, `move.accuracy`, `move.ailments`, `move.effect`, `move.multihit`, `move.ohko`, `move.pp`, `move.shortEffect`, `move.statChanges`, `presence.abilities`, `presence.items` |
| `champions` | `ability.effect`, `ability.shortEffect`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.effect`, `move.flags`, `move.power`, `move.pp`, `move.shortEffect`, `move.statChanges`, `move.target`, `move.type`, `presence.abilities`, `presence.formes`, `presence.items`, `presence.moves` | `ability.flags`, `forme.abilities`, `forme.baseExperience`, `forme.baseStats`, `forme.evYield`, `forme.height`, `forme.hiddenAbilityUnreleased`, `forme.types`, `forme.weight`, `item.effect`, `item.fling`, `item.naturalGift`, `item.price`, `move.category`, `move.cooldown`, `move.critRatio`, `move.drain`, `move.duration`, `move.executionFrames`, `move.heal`, `move.hpCut`, `move.multihit`, `move.ohko`, `move.plusMove`, `move.priority`, `move.range`, `move.recoil`, `move.rogueMega`, `move.styles`, `move.windUpFrames`, `species.baseFriendship`, `species.catchRate`, `species.eggGroups`, `species.genderRatio`, `species.growthRate`, `species.hatchCycles`, `type.damageTaken` | `item.price` |
<!-- generated:end side-game-fields -->

In Champions, `species.catchRate` and `species.baseFriendship` are the generation value, because no source checked gives a Champions value or says it differs. Serebii's Champions species pages (four of the 254 read) show no friendship, and a capture rate only as an empty cell in Mega blocks. Bulbapedia's page on the game describes recruiting Pokémon and bringing them from Pokémon HOME and never mentions catching or friendship, so do not read the two numbers as evidence that the game uses them. They carry no marker: no source says that the value differs or that the mechanic is missing ([ticket 165](../.plan/maps/all-generations/tickets/165-champions-catch-rate-friendship.md)).

## DLC item prices

PokeAPI has no price row for The Isle of Armor, The Crown Tundra, The Teal Mask and The Indigo Disk. A DLC adds to its base game and its shops, so a DLC group takes the price of a DLC area's shop, else the base game's. An item the base game does not price stays `no-source`.

## Legends: Arceus drop material prices

The prices of the 26 Hisuian drop materials (26 sell prices, 18 buy prices) ship as `price` in the `legends-arceus` history of each item, from that item's page on Bulbapedia (`community-compiled`, numbers only, [ticket 159](../.plan/maps/all-generations/tickets/159-ship-hisuian-material-prices.md)). No higher-tier source holds any of them, so nothing checks them. The one guard is inside the source: a buy price is 4 times the sell price in every row that has both, and the build fails if a row breaks that. The ratio never fills a missing price: eight materials have no `buy`, as their page gives `N/A`.

- Sootfoot Root sells for 75. Beni's offer of 100 apiece is one character's own trade, not a shop price, and no field holds it.
- These 26 items have no effect text and no sprite: no approved source holds either.

## Absent values

A required field can be absent only through an entry in the exceptions list. Optional fields that upstream does not supply are omitted, never `null`. Each group below lists a count and at most five example IDs.

<!-- generated:begin absent-values -->
| Type | Field | Count | Reason | Examples |
|---|---|---|---|---|
| forme | `baseExperience` | 49 | PokeAPI and @pkmn have no base experience for the Legends: Z-A mega. PKHeX's personal_za gives it, and the build fills it after this check. | `absol-mega-z`, `barbaracle-mega`, `baxcalibur-mega`, `chandelure-mega`, `chesnaught-mega`, and 44 more |
| forme | `baseExperience` | 4 | PokeAPI has no EV yield or base experience for the Ogerpon Terastal forme. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| forme | `evYield` | 49 | PokeAPI and @pkmn have no EV yield for the Legends: Z-A mega. The za-textport dump gives it, and the build fills it after this check. | `absol-mega-z`, `barbaracle-mega`, `baxcalibur-mega`, `chandelure-mega`, `chesnaught-mega`, and 44 more |
| forme | `evYield` | 4 | PokeAPI has no EV yield or base experience for the Ogerpon Terastal forme. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| forme | `height` | 4 | PokeAPI has no height for the Ogerpon Terastal forme, and @pkmn has no height. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| forme | `weight` | 1 | PokeAPI and @pkmn give Eternatus-Eternamax no weight. | `eternatus-eternamax` |
| item | `introducedIn` | 1 | PokeAPI row 543 has no game indices and @pkmn has no Oak's Parcel. | `oaks-parcel` |
| item | `introducedIn` | 1 | PokeAPI-only row 2278 has no game indices and no @pkmn entry. | `hopo-berry` |
| item | `name` | 1 | PokeAPI-only row 2278 has no English name and @pkmn has no Hopo Berry. | `hopo-berry` |
<!-- generated:end absent-values -->

## Description gaps

`flavorText` on moves, abilities and items is the games' own description. PokeAPI supplies it, and Bulbapedia's copy of the game text fills only what PokeAPI lacks. Nothing is built from a template or copied from a machine's move. So some records have no text:

- **Checked and empty.** Neither source has a usable text for the records below: a placeholder, a removed-move notice, an unfilled variable or a page whose markup cannot be read counts as none. Generation 1 has no descriptions in the games.
- **Abilities.** Bulbapedia gives ability text per generation. It fills each version group of that generation where the ability is present and PokeAPI has no text.
- **DLC groups.** A DLC group with no text of its own counts its base game's, which is also what a view reads.
- **The Champions item count is doubtful**, because its presence list is suspected to be too long.

<!-- generated:begin flavor-text-gaps -->
Records with no text for any game:

- Moves (5): `blazing-torque`, `combat-torque`, `magical-torque`, `noxious-torque`, `wicked-torque`
- Abilities (0): none
- Items: 300 Dynamax Crystals, 129 machines and 87 others: `battle-pocket`, `berserk-gene`, `candy-jar`, `catching-pocket`, `hyper-aspear-berry`, `hyper-babiri-berry`, `hyper-charti-berry`, `hyper-cheri-berry`, `hyper-chesto-berry`, `hyper-chilan-berry`, `hyper-chople-berry`, `hyper-coba-berry`, `hyper-colbur-berry`, `hyper-grepa-berry`, `hyper-haban-berry`, `hyper-hondew-berry`, `hyper-kasib-berry`, `hyper-kebia-berry`, `hyper-kelpsy-berry`, `hyper-lum-berry`, `hyper-occa-berry`, `hyper-oran-berry`, `hyper-passho-berry`, `hyper-payapa-berry`, `hyper-pecha-berry`, `hyper-persim-berry`, `hyper-pomeg-berry`, `hyper-qualot-berry`, `hyper-rawst-berry`, `hyper-rindo-berry`, `hyper-roseli-berry`, `hyper-shuca-berry`, `hyper-sitrus-berry`, `hyper-tamato-berry`, `hyper-tanga-berry`, `hyper-wacan-berry`, `hyper-yache-berry`, `lastrange-ball`, `mail`, `medicine-pocket`, `poke-ball-key-item`, `pokedex`, `power-up-pocket`, `recipe-aux-evasion`, `recipe-aux-guard`, `recipe-aux-power`, `recipe-aux-powerguard`, `recipe-bean-cake`, `recipe-choice-dumpling`, `recipe-dire-hit`, `recipe-feather-ball`, `recipe-fine-remedy`, `recipe-full-heal`, `recipe-full-restore`, `recipe-gigaton-ball`, `recipe-grain-cake`, `recipe-great-ball`, `recipe-heavy-ball`, `recipe-honey-cake`, `recipe-hyper-potion`, `recipe-jet-ball`, `recipe-jubilife-muffin`, `recipe-leaden-ball`, `recipe-max-elixir`, `recipe-max-ether`, `recipe-max-potion`, `recipe-max-revive`, `recipe-mushroom-cake`, `recipe-old-gateau`, `recipe-poke-ball`, `recipe-pokeshi-doll`, `recipe-potion`, `recipe-remedy`, `recipe-revive`, `recipe-salt-cake`, `recipe-scatter-bang`, `recipe-smoke-bomb`, `recipe-star-piece`, `recipe-stealth-spray`, `recipe-sticky-glob`, `recipe-super-potion`, `recipe-superb-remedy`, `recipe-swap-snack`, `recipe-twice-spiced-radish`, `recipe-ultra-ball`, `recipe-wing-ball`, `strange-ball`

Present records with no text, per version group:

| Version group | Moves | Abilities | Items |
|---|---|---|---|
| `red-green-japan` | 165 of 165 | - | 127 of 127 |
| `blue-japan` | 165 of 165 | - | 127 of 127 |
| `yellow` | 165 of 165 | - | 127 of 127 |
| `red-blue` | 165 of 165 | - | 127 of 127 |
| `gold-silver` | 0 of 251 | - | 64 of 209 |
| `crystal` | 0 of 251 | - | 62 of 209 |
| `ruby-sapphire` | 0 of 354 | 0 of 76 | 37 of 316 |
| `colosseum` | 0 of 1 | 0 of 76 | - |
| `firered-leafgreen` | 0 of 354 | 0 of 76 | 11 of 316 |
| `emerald` | 0 of 354 | 0 of 76 | 9 of 316 |
| `xd` | 0 of 18 | 0 of 76 | - |
| `diamond-pearl` | 0 of 467 | 0 of 123 | 71 of 513 |
| `platinum` | 0 of 467 | 0 of 123 | 67 of 513 |
| `heartgold-soulsilver` | 0 of 467 | 0 of 123 | 2 of 513 |
| `black-white` | 0 of 559 | 0 of 164 | 16 of 622 |
| `black-2-white-2` | 0 of 559 | 0 of 164 | 2 of 622 |
| `x-y` | 0 of 617 | 0 of 191 | 41 of 744 |
| `omega-ruby-alpha-sapphire` | 0 of 621 | 0 of 191 | 4 of 763 |
| `sun-moon` | 6 of 707 | 0 of 233 | 173 of 1035 |
| `ultra-sun-ultra-moon` | 0 of 710 | 0 of 233 | 140 of 1041 |
| `lets-go-pikachu-lets-go-eevee` | 0 of 227 | - | - |
| `sword-shield` | 0 of 698 | 0 of 267 | 325 of 1430 |
| `the-isle-of-armor` | 0 of 698 | 0 of 267 | 325 of 1430 |
| `the-crown-tundra` | 0 of 698 | 0 of 267 | 325 of 1430 |
| `brilliant-diamond-shining-pearl` | 33 of 545 | 0 of 159 | 1 of 27 |
| `legends-arceus` | 0 of 177 | - | 45 of 285 |
| `scarlet-violet` | 5 of 697 | 0 of 310 | 545 of 1855 |
| `the-teal-mask` | 5 of 697 | 0 of 310 | 545 of 1855 |
| `the-indigo-disk` | 5 of 697 | 0 of 310 | 545 of 1855 |
| `legends-za` | 0 of 340 | - | - |
| `mega-dimension` | 0 of 340 | - | - |
| `champions` | 40 of 525 | 0 of 228 | 1606 of 1782 |
<!-- generated:end flavor-text-gaps -->

## Older effect texts

`effect` of an ability holds PokeAPI's change row in Ruby and Sapphire and in Diamond and Pearl, where Emerald or Platinum changed the text. PokeAPI has no such row for a move. Its rows for changes between generations are not read, because each generation already has its own text.

## Text redactions

A redaction removes one field from a record, `flavorText` included, when a rights holder names its text. Matching the games' wording is not a reason on its own. See [NOTICE](../NOTICE).

<!-- generated:begin text-redactions -->
No text is redacted.
<!-- generated:end text-redactions -->

## Pokédex coverage

Each version group carries `pokedexCoverage`: `present`, `no-dex` or `not-in-sources`. Groups that are not `present` are listed here.

<!-- generated:begin pokedex-coverage -->
| Version group | `pokedexCoverage` | Reason | Citation |
|---|---|---|---|
| `colosseum` | `no-dex` | Pokémon Colosseum has no Pokédex. PokeAPI lists no pokedex for the version group. | https://pokeapi.co/api/v2/version-group/colosseum (pokedexes is empty) |
| `xd` | `no-dex` | Pokémon XD: Gale of Darkness has no Pokédex. PokeAPI lists no pokedex for the version group. | https://pokeapi.co/api/v2/version-group/xd (pokedexes is empty) |
<!-- generated:end pokedex-coverage -->

## Added Legends: Arceus and Z-A items

- Records of `tables/added-items.json` have no `effect`, `availability`, `fling` or sprite.
- Legends: Arceus, no `flavorText`: the 43 recipes, which have no page on Bulbapedia, and `poke-ball-key-item` and `pokedex`, whose pages hold no description of the key item.
- Legends: Arceus, no price:
  - The 25 recipes Craftworks does not sell. The other 18 have a `buy` price from its shop table.
  - The 48 other items whose page gives no price: the balms, Old Verses, Lost Satchels, journals, `hometown-muffin`, `secret-medicine` and other key items.
- The Tempting, Survival and Warding Charms have a `sell` price only. Their buy price rises with the number held, and `price.buy` holds one number.
- No source lists the items of Legends: Z-A, so their presence there is not stated. Their `flavorText` names `legends-za` or `mega-dimension`.
- Strange Ball stays unknown in Legends: Arceus, because PKHeX also lists it as unreleased.
- `cherished-ring-1` belongs to side mission 003, "Sableye in the Cemetery", and `cherished-ring-2` to side mission 140, "A Message from Across Dimensions" (Bulbapedia's Cherished Ring page).
- `snowball-hisui` is the thrown Snowball of Legends: Arceus. The held item `snowball` still carries PokeAPI's text for that game.
- Colorful Screw prices of the plushes are not on the item. They are shop rows.

## Tiers, formats and ability ratings

- They are Showdown's opinions and rules, not game data, and are as old as the installed release. `asOf` is the date of the last change to a file they were read from.
- Rules that Showdown writes as code do not ship, and `hasCodeRules` marks a format whose lists are therefore incomplete. This data cannot tell whether a team is legal.
- A missing `doubles` or `nationalDex` means the row for that ruleset states none. Showdown's code then uses the singles tier. Files `1` and `2` hold neither.
- A tier of `Illegal` is left out. A forme missing from a tier file has no usable tier listed by Showdown.
- Names in a file's `unmatched` have a tier on Showdown that the pinned `@pkmn` packages do not know yet.
- The tiers of invented game modes (`gen9halloween`, `gen9touhoumons`) do not ship. Their formats are in `formats.json`.

## Random-battle sets

- The files do not reproduce Showdown's teams. Items, EVs, IVs and natures of standard sets, team-building rules and most levels are decided in its code.
- A repeated move in Generation 1 makes it likelier. No odds are given.
- No sets exist for Legends: Arceus or Legends: Z-A, and the sets of invented modes are left out.
- Draft Factory members have a Hidden Power type in Showdown's file on some entries. None has the move and the generator ignores it, so it does not ship.
- A set that names something the pinned `@pkmn` packages do not know is left out whole, and the file's `unmatched` lists the name.
- `taurospaldea` in the Roster Ranch Rumble file is Paldean Tauros Combat Breed, by a checked-in mapping.
- A matchup has no ID, and its position can change between releases.
- Neither `dex.competitive` nor `dex.cap` exists on `dex.at(...)`.

## CAP and special entries

- CAP is fan-made. Its records come from the pinned `@pkmn` packages and have only the fields those give: no catch rate, growth rate, base experience, EV yield, category or shape. CAP moves and abilities have no `introducedIn`.
- A CAP learnset is filed under the last games of each generation (`heartgold-soulsilver` for 4, `scarlet-violet` for 9), because Showdown records only the generation.
- A CAP evolution has no friendship threshold, and its `recordedIn` is empty.
- MissingNo.'s `bird` type has no type record.
- Neither `dex.cap` nor `dex.special` exists on `dex.at(...)`.
- No reuse terms for CAP names and designs were found beyond Pokémon Showdown's MIT licence.

## Battle facility pools

`dex.battleFacilities` holds the pools that Bulbapedia's facility pages and pret's tables state.

- Black Tower and White Treehollow trainers' pools do not ship.
- Fixed facility teams and known opponents with their own list, such as Battle Tree's special trainers and the Battle Tower bosses, are trainer battles, not pools.
- The Verdanturf and Fallarbor Battle Tent sets come from pret alone. No tent trainer has a name, and a tent trainer has a class only where a Frontier trainer of the same pret class names it.
- IVs ship only where a page states them: none for Crystal (it has DVs), Sword and Shield's Battle Tower, the Battle Subway, Battle Tree, Battle Royal Dome, Brilliant Diamond and Shining Pearl or Legends: Arceus. Diamond and Pearl trainers 201 to 220 have none.
- Emerald's Battle Factory rows cover opponents, not rental Pokémon. The game takes the round from the Battle Tower's Level 50 streak, and which battle is the round's last from the Battle Factory. The round of battles 57 to 63 reads past the game's table and gives random IVs, so it has no row.
- A facility's trainer pages sometimes write a different nature with no stat effect (Hardy, Docile, Quirky) from the facility's full list. The full list's ships.
- The Battle Pike's `group` 1 to 4 goes by the Pike win streak, counted in rooms: up to 280, up to 560, up to 840, and above.
- The stats of Brilliant Diamond and Shining Pearl sets come with no level.
- Sword and Shield's Battle Tower is `partial`: trainers whose sets no page lists are left out. The rank the page writes as `MAX` is 11.
- Where pret's Diamond and Pearl or Emerald trainer lists differ from Bulbapedia's, pret's ship.
- Battle Pyramid wild Pokémon have no slot rates.
- Sword and Shield rental Pokémon have no natures or EVs: the page says only that natures are neutral.

## Trainer battles

`dex.trainers` holds what Bulbapedia's location tables and team blocks state.

- Location tables give no moves, abilities, IVs, AI flags or used items. In Generations 1 to 4 and Legends: Z-A some come from the games' tables; elsewhere most ordinary trainers have none. `area`, `dynamax`, `gigantamax` and `alpha` are not filled yet. `multi` is set only where a table says Multi Battle, and `role` only where a heading says partner.
- A battle type is stated only where a page notes it.
- A table or block that names no game, names a Pokémon, move or item pkdex cannot join, or depends on a condition pkdex cannot express is left out. A value noted with such a condition is dropped. The build report lists each one by page.
- A table marked with only a generation number takes its games from its heading, else from the region of its location. Where neither says, it is listed and does not ship.
- A rematch is a team of the battle it repeats where its row, divider or heading says so, and the place and trainer class are the same. A numbered story battle, a tournament team, a Battle Chateau writ, a rematch the game holds but never uses (`unused`) and a trainer who comes with several teams that nothing tells apart stay battles of their own.
- More than one `after` can hold at once, such as two badges. The team with the latest story point is the one meant.
- A condition that only another heading or divider states, such as a room or a visit, is not read. Nor are the weekdays and times at which a trainer calls for a rematch.
- `prize` is money, Battle Points or Poké Coupons. Items won, such as Poké Balls in Let's Go, are not held. A prize that two people pay together stands on each.
- A Shadow Pokémon without a `ShadowPokemon` record is listed in the build report.
- A value noted for a condition that a team does not have is left off that team.
- Where two tables of one battle disagree, the page named for the trainer ships, else a team block, else the first table (`tables/trainer-conflicts.json`).
- Stadium, Stadium 2 and Battle Revolution teams and trainer dialogue do not ship. Random facility pools are under [Battle facility pools](#battle-facility-pools).
- A pret row adds values only where it joins one Bulbapedia team on game, class, species and levels. About 1,180 rows join none or more than one, so they add nothing. The build report lists them.
- Red, Blue and Yellow have no used items and no AI flags. Diamond and Pearl have no AI flags. A Red, Blue or Yellow Pokémon with no listed moves is not marked `defaultMoves`.
- Legends: Z-A has no IVs, natures or abilities from the game's table, and the flag that makes a trainer Mega Evolve their last Pokémon is not read. A Vivillon, Flabébé or Furfrou there ships as the base forme.
- 3,394 Legends: Z-A table rows join no Bulbapedia team, so their battles have no name and no place.
- The 4 replacement Japanese Trainer Hill trainers have no moves. The 6 default Japanese Trainer Tower trainers have no moves, names or items.
- Trainer Hill pairs marked as a potential Double Battle ship as two battles, without saying they can join up.
- World Championships lists carry no `tournament`.
- The World Tournament download `you-challenge-the-unova-league-too` was released in Japan and Korea and never in English. Neither `edition` value says that, so its four battles have none.
- World Finalist Abel's list is the corrected one, which only the international download has. In the Japanese download his Metagross knows Ice Beam instead of Ice Punch, and that list does not ship.
- `edition` says which releases a card or download had, from Bulbapedia (`tables/trainer-editions.json`). `international` covers every game that is not Japanese, but no card was released in Europe or Korea.
- A battle from an e-Reader card has `condition.eReader`. How many cards, or strips of a card, one trainer takes is not recorded. The 4 replacement trainers of the Japanese Trainer Hill are in the game and not on a card, so they have `condition.eReaderCards` instead.
- `Game.trainerCoverage` is a checked-in table (`tables/trainer-coverage.json`). `present` means every row of the game's own trainer table ships, not that every field is filled.

## Shops and items on the ground

Both come from Bulbapedia's shop tables and item lists, so they hold what the pages do. The build reports how much it leaves out of each kind.

- A shop table whose page does not say which games it is in is left out.
- Stock that is not a pkdex item, such as clothes and furniture, is left out.
- Prices in Merit Points, Pokémiles, Pokéathlon points, Mega Shards, Berry Powder, volcanic ash and the Ramanas Park slates have no `currency` and are left out. No shop table read has a price in League Points or Grand Underground spheres.
- A shop note that is not a badge or trial count, an update, the National Pokédex or the end of the story is kept only as `condition.other`.
- Item pickups leave out gifts, purchases, rewards and Berry trees, which the build tells apart by the words of the row, so a few rows may be on the wrong side. Rows that list several items of which one appears are left out.
- A page that is no pkdex location gives no pickup rows. That includes Bulbapedia's item subpages for the large areas of Legends: Arceus.
- Where shops of one version group show different Pokédollar prices for an item, the shops ship and the item gets no price from them.
- pret checks the Pokédollar prices of Red, Blue, Gold, Silver, Crystal, Emerald, FireRed and LeafGreen, and wins where a shop table differs. The shop's own `stock` keeps the page's number. No pret table is read for Yellow, Ruby, Sapphire, Colosseum, XD or Generation 4.
- Item price tables of item pages are not read, so an item no shop table lists keeps `no-source`.
- There is no `limit` on any line: no source was read for it.
