# Limitations

What pkdex does not cover, and the known gaps in what it does. The tables marked generated are rebuilt from the checked-in exception and coverage lists at each release. `main` between releases shows the last release's figures.

## Scope

- **A Gen 9 snapshot, with history.** Top-level values describe the current games. Per-version-group differences sit in each record's `history`; see [Overlays and missing values](./schema/overlay.md). Where no source gives a group its own value, the value is inferred from the group's generation; see [Side-game inferred fields](#side-game-inferred-fields).
- **English only.** Display names are English. No other language ships.
- **Names, genus and sprites.** Nintendo and The Pokémon Company names, the genus and sprite URLs ship by tolerance, see [NOTICE](../NOTICE). Sprites are not included: pkdex gives URLs that point at upstream hosts.
- **No Pokédex entries.** Entry text does not ship. Read it from PokeAPI through `sourceIds.pokeapi`.
- **Event references.** An event reference holds only within one `dataVersion`. Do not store one across versions.
- **Runtimes.** Node 22.12 and later is supported. Other runtimes are best effort.
- **Data no source supplies.** The [final gap report](../.plan/maps/all-generations/assets/final-gap-report.md) lists every missing value by game, what pkdex ships instead and what might close it.

## Release cadence

- PokeAPI's GraphQL can trail its REST API. A release may skip a week while the two catch up.
- `main` between releases shows the last release's figures in the generated tables below.

## Alcremie

Alcremie's appearances are its nine creams. Its 54 non-Strawberry sweet looks ship no sprites and no `sourceIds`. Read them from Milcery's `heldItem` conditions.

## Encounter coverage

PokeAPI does not cover every game completely. A game's encounter block carries a `coverage` status: `present`, `partial`, `species-and-levels`, `species-and-levels-shared` or `none`. Read it before you treat an empty list as "not found here". Each `partial` gap cites the PokeAPI issue that tracks it, and `none` reads "zero rows in PokeAPI". The two `species-and-levels` states have no encounter rows and a `wildLevels` list from PKHeX instead (see [PKHeX wild level data](#pkhex-wild-level-data)). A game that has both encounter rows and wild level rows is `present` or `partial`, which describes its encounter rows, and its `encounterCoverage.wildLevels` (`own` or `shared`) says that the `wildLevels` list is there too. No game uses this yet. Scarlet, Violet and the two DLC packs have no encounter rows: PokeAPI has no location areas for Paldea, and Serebii's area pages give species with no level range, rate or method, so no full encounter rows were added (ticket 112). They have place rows instead (`encounterCoverage.wildPlaces`, see [Wild place rows](#wild-place-rows)), which are not encounters and do not change the coverage status.

<!-- generated:begin encounter-coverage -->
Gaps that affect every game:

- Trade encounters are missing from the PokeAPI data. ([PokeAPI/pokeapi#1451](https://github.com/PokeAPI/pokeapi/issues/1451))
- Pokemon that appear only once in a game, such as gifts and static encounters, are partly missing from the PokeAPI data. ([PokeAPI/pokeapi#695](https://github.com/PokeAPI/pokeapi/issues/695))

| Version | Coverage | Notes |
|---|---|---|
| `alpha-sapphire` | `partial` | PokeAPI lists 526 rows against 1.5k to 4k for neighbouring games, and the backfill is still under way upstream. Upstream pull request #1542 adds the surfing and fishing encounters. ([PokeAPI/pokeapi#1542](https://github.com/PokeAPI/pokeapi/issues/1542))<br>Upstream pull request #1732 adds the Routes 101 to 110 encounters (2026-11-20). Other areas may still be missing. ([PokeAPI/pokeapi#1732](https://github.com/PokeAPI/pokeapi/issues/1732)) |
| `black` | `present` | - |
| `black-2` | `present` | - |
| `blue` | `present` | - |
| `blue-japan` | `present` | - |
| `brilliant-diamond` | `partial` with `wildLevels` `own` | Encounter rows are the walking, cave, surf, fishing, Poké Radar and swarm tables of the Sinnoh route, cave and city pages on Bulbapedia, for the places whose page table maps to PokeAPI's areas; towns with one row and places a page lists without floors while PokeAPI splits them by floor or room are left out. Each row's species and levels are checked against the game's wild file (encounter_bd), which is the higher tier. The Grand Underground, the Honey Tree, gifts, trades, eggs, fossils, forms and rows whose rate is no whole percent are not included. wildLevels holds the lowest and highest level of each forme in that file. Shining Pearl has its own file. (Bulbapedia Template:Catch/entrybdsp pages (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>The wild file is the check for every encounter row. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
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
| `legends-arceus` | `species-and-levels` | No encounter rows. wildLevels holds the lowest and highest level of each forme in the game's wild file (encounter_la). The levels include alpha, space-time distortion and mass outbreak slots. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>PokeAPI has no Hisui encounter data. ([PokeAPI/pokeapi#1017](https://github.com/PokeAPI/pokeapi/issues/1017)) |
| `legends-za` | `species-and-levels` | No encounter rows. wildLevels holds the lowest and highest level of each forme in the game's wild file (encounter_za). The Mega Dimension DLC has its own file. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
| `lets-go-eevee` | `present` | - |
| `lets-go-pikachu` | `present` | - |
| `mega-dimension` | `species-and-levels` | No encounter rows. wildLevels holds the lowest and highest level of each forme in the game's wild file (encounter_hyperspace_za, the Hyperspace file). ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
| `moon` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `omega-ruby` | `partial` | PokeAPI lists 526 rows against 1.5k to 4k for neighbouring games, and the backfill is still under way upstream. Upstream pull request #1542 adds the surfing and fishing encounters. ([PokeAPI/pokeapi#1542](https://github.com/PokeAPI/pokeapi/issues/1542))<br>Upstream pull request #1732 adds the Routes 101 to 110 encounters (2026-11-20). Other areas may still be missing. ([PokeAPI/pokeapi#1732](https://github.com/PokeAPI/pokeapi/issues/1732)) |
| `pearl` | `present` | - |
| `platinum` | `present` | - |
| `red` | `present` | - |
| `red-japan` | `present` | - |
| `ruby` | `present` | - |
| `sapphire` | `present` | - |
| `scarlet` | `species-and-levels-shared` with `wildPlaces` | No encounter rows. Scarlet, Violet, The Teal Mask and The Indigo Disk share one wild file (encounter_wild_paldea) with no version or DLC split. wildLevels is that whole file for this game, so a forme may be in the other version only (Oranguru and Passimian are listed for both) or in a DLC area only. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for the base game, by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Only a fixed spawn and a Tera battle have a level. There is no method, rate or condition, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `shield` | `present` | - |
| `shining-pearl` | `partial` with `wildLevels` `own` | Encounter rows are the walking, cave, surf, fishing, Poké Radar and swarm tables of the Sinnoh route, cave and city pages on Bulbapedia, for the places whose page table maps to PokeAPI's areas; towns with one row and places a page lists without floors while PokeAPI splits them by floor or room are left out. Each row's species and levels are checked against the game's wild file (encounter_sp), which is the higher tier. The Grand Underground, the Honey Tree, gifts, trades, eggs, fossils, forms and rows whose rate is no whole percent are not included. wildLevels holds the lowest and highest level of each forme in that file. Brilliant Diamond has its own file. (Bulbapedia Template:Catch/entrybdsp pages (CC BY-NC-SA 2.5), read through the MediaWiki API)<br>The wild file is the check for every encounter row. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild)) |
| `silver` | `present` | - |
| `soulsilver` | `present` | - |
| `sun` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `sword` | `present` | - |
| `the-crown-tundra-shield` | `present` | - |
| `the-crown-tundra-sword` | `present` | - |
| `the-indigo-disk-scarlet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Indigo Disk (the Terarium), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Only a fixed spawn and a Tera battle have a level. There is no method, rate or condition, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `the-indigo-disk-violet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Indigo Disk (the Terarium), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Only a fixed spawn and a Tera battle have a level. There is no method, rate or condition, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `the-isle-of-armor-shield` | `present` | - |
| `the-isle-of-armor-sword` | `present` | - |
| `the-teal-mask-scarlet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Teal Mask (Kitakami), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Only a fixed spawn and a Tera battle have a level. There is no method, rate or condition, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `the-teal-mask-violet` | `none` with `wildPlaces` | zero rows in PokeAPI<br>No wildLevels: the one wild file for the Paldea games has no DLC split, so none is shipped for a DLC game. See scarlet and violet. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for The Teal Mask (Kitakami), by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Only a fixed spawn and a Tera battle have a level. There is no method, rate or condition, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `ultra-moon` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `ultra-sun` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `violet` | `species-and-levels-shared` with `wildPlaces` | No encounter rows. Scarlet, Violet, The Teal Mask and The Indigo Disk share one wild file (encounter_wild_paldea) with no version or DLC split. wildLevels is that whole file for this game, so a forme may be in the other version only (Oranguru and Passimian are listed for both) or in a DLC area only. ([kwsch/PKHeX@cd20cbe](https://github.com/kwsch/PKHeX/tree/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/legality/wild))<br>Place rows, not encounters: wildPlaces lists the formes that Serebii's area pages list for the base game, by PokeAPI location (PokeAPI has no area for these places), as a wild species of the place, a fixed spawn or a wild Tera battle. Only a fixed spawn and a Tera battle have a level. There is no method, rate or condition, and a page does not split a Pokémon between Scarlet and Violet unless its map has a Scarlet-only or Violet-only layer for it. (Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)) |
| `white` | `present` | - |
| `white-2` | `present` | - |
| `x` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `xd` | `present` | - |
| `y` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `yellow` | `present` | - |
<!-- generated:end encounter-coverage -->

## Sprite gaps

These forms and items have no sprite URL. Nothing borrows a sprite for them unless the reason says so.

<!-- generated:begin sprite-gaps -->
| Type | Count | Reason | Examples |
|---|---|---|---|
| forme | 4 | PokeAPI has no pokemon row and no form row with sprites for this forme (the Tera Ogerpon looks). Nothing borrows. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| item | 26 | A Legends: Arceus drop material from tables/drop-materials.json: no PokeAPI row, so no PokeAPI sprite. | `apricorn`, `ball-of-mud`, `black-tumblestone`, `bugwort`, `caster-fern`, and 21 more |
| item | 14 | No PokeAPI sprite exists for this item, or the item has no PokeAPI row. | `berry`, `bitter-berry`, `burnt-berry`, `gold-berry`, `ice-berry`, and 9 more |
<!-- generated:end sprite-gaps -->

## Game mechanics

Each version group carries `mechanics`: which of nine mechanics its games have. `not-in-sources` means no source pkdex reads shows the state, which is not the same as `absent`. The citation of each state is in `tables/mechanics.json`.

Some mechanics of one game have no field, because no source pkdex reads supplies their data:

- Legends: Arceus: the Agile and Strong styles' power, the Strong style's accuracy and the three styles' action times (speed values) ship as `Move.styles` (see [Style values](#style-values)). Effort levels ship as `dex.effortLevels` and frostbite and drowsy as `dex.statusConditions`; the rules they cannot express are in [Effort level rules](#effort-level-rules) and [Status condition rules with no field](#status-condition-rules-with-no-field).
- Legends: Z-A and Mega Dimension: the Plus Move and Rogue Mega Evolution variants of moves, with their own power, cooldown and frames, and the duration, frame and range columns of the move list. Base-move cooldowns ship as `Move.cooldown` ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-legends-z-a-move-cooldowns-from-bulbapedia-ticket-126), ticket 126), from one page with no higher-tier check of the number.
- Let's Go: awakening values.

Champions calculates stats with its own formula. pkdex ships base stats and no calculated stats, so the formula has no field. `@pkmn/mods` holds it as code: outside the level clause rule, HP is the base stat plus the Stat Points plus 75, and any other stat is the base stat plus the Stat Points plus 20, before the nature.

## Legends: Z-A and Mega Dimension data

The Legends: Z-A and Mega Dimension groups read a game data dump, projectpokemon/za-textport, for the values no other source gives. Both groups take the same rows, because the dump has one Pokémon table and one move table for the game and its DLC.

The dump fills, for the 514 formes and 340 moves of the roster: base stats (so Meditite and Medicham Attack has a value), types, abilities, the hidden slot, effort yields, egg groups, and the move fields `type`, `power`, `critRatio`, `drain`, `heal` and `recoil`. Only numbers and ids are read, and no game text.

What the dump does not give stays a `no-source` marker:

- Move `accuracy` and `pp`. The dump's Z-A move table has no field for either. Its legacy move table (`waza_array`) has both, but it is the table of an earlier game with a usability flag, not Z-A's own values, so it is not read for them.
- Whether a forme's hidden ability is handed out in the game (`hiddenAbilityUnreleased`). The dump says only that a hidden slot exists.
- Ability slots of the 37 formes that Legends: Z-A added (new Megas). Their rows copy the base species' slots, so they are not read, and such a forme keeps the abilities of the snapshot.
- `baseExperience` of the Z-A Megas. The dump holds an addend to it, not the value.
- Move effect structure the dump has no field for: `ailments`, `multihit`, `ohko`, `statChanges`, `effect` and `shortEffect`.

The rule for Z-A moves: the game has no PP and no accuracy in play. A move has a cooldown and a base power, and Serebii's Z-A attack list (read by hand on 2026-12-10, not a build input) shows only those two columns. pkdex ships no PP and no accuracy for these groups and invents none. The two fields stay `no-source` markers, because the mechanics table has no cell that could say the game lacks them (changing that is a schema decision, see ticket 106). `HitPer` in the dump's `waza_param_array.json` is a hit chance in an animation table, not accuracy, and is not read.

Egg groups are filled for the Z-A groups although the game has breeding in the mechanics table as `not-in-sources`: the dump holds a row for each species whether or not the game uses it, so the row stands for the field.

Where the dump and another source disagree, the build fails unless an `exceptions/history-conflicts.json` entry records which one wins. Two entries exist, both for the top-level Attack of `starmie-mega`.

## PKHeX personal table data

The per-game groups from Red and Blue to Scarlet and Violet read the personal tables of kwsch/PKHeX (22 tables, GPL-3.0-or-later, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)). A table is the game's own value, so it wins over PokeAPI and `@pkmn` where they disagree, and each disagreement is an entry in `exceptions/history-conflicts.json` (736 today, most of them Scarlet and Violet friendship and base experience against PokeAPI's snapshot).

The tables fill, per game: types, base stats, ability slots, effort yields, egg groups, gender ratio, growth rate, hatch cycles, base friendship, base experience, catch rate, height and weight. They close the Let's Go effort yields and egg groups, and the Legends: Arceus abilities, effort yields and egg groups.

What the tables do not give stays a `no-source` marker:

- Red/Green and Blue (Japan), Colosseum, XD, Legends: Z-A, Mega Dimension and Champions have no PKHeX table. XD has the Pokemon-XD-Code tables below.
- The Generation 1 and 2 tables have no effort yield (those games use stat experience), and Generation 1 has no gender, friendship, hatch cycles or egg groups. Generation 2 has no friendship byte: its value comes from pret (see below).
- Height is not read in Black, White, Black 2 and White 2: the table stores decimetres.
- Rows that repeat another forme's values are not read: the ability slots of Totem and Zen formes, the Generation 3 Deoxys row and the default row of the four gender-forme species.
- Let's Go and Legends: Arceus rows can copy the values of earlier games for species the game did not change, and the build reads them as the table holds them. The mechanics table still marks those groups' abilities and effort yield as `not-in-sources`, because a row alone does not prove the game uses the mechanic.
- The four Tapus' hidden ability (Telepathy) shows in Sun and Moon and Ultra Sun and Ultra Moon because the table holds it. PKHeX's encounter and gift data for those games fixes their first ability, so `exceptions/unreleased-hidden.json` marks the slot `hiddenAbilityUnreleased` there, and the table is not what sets the mark. The hidden slot of the small and large Pumpkaboo and Gourgeist sizes (Insomnia) and of Vivillon Fancy (Friend Guard, from the species row: the table has no row of its own for a pattern) comes from the table in the same way, and `exceptions/unreleased-hidden.json` marks it in `x-y`, `omega-ruby-alpha-sapphire`, `sun-moon` and `ultra-sun-ultra-moon`. PKHeX's wild slot files, Friend Safari list, gift databases and egg rules hand out no such Pumpkaboo with it (the Friend Safari holds only the average size, and the Super size is the one with hidden-slot gifts), no Gourgeist at all, and no Fancy Vivillon with it (every Fancy gift is first or second ability). The Gourgeist conclusion is an inference from evolution, and the Fancy conclusion rests on PKHeX alone. The Poké Ball pattern is an appearance of Vivillon and shows the species' slot.


## PKHeX wild level data

PokeAPI has no encounter rows for Legends: Arceus, Brilliant Diamond, Shining Pearl, Scarlet, Violet, Legends: Z-A and Mega Dimension. For these seven games the build reads the wild files of kwsch/PKHeX (the same pin as the personal tables, GPL-3.0-or-later, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)) into a **wild level index**: for each forme the game's file lists, the lowest and highest level over all its slots. It is not an encounter list. The files hold no rate, and a method only for Brilliant Diamond and Shining Pearl, so the index has no method, place, rate or condition, and the encounter lists of these games stay empty. Their `coverage` is `species-and-levels` (or `species-and-levels-shared`), and the rows are in `wildLevels` of the encounter block and in `indexes/forme-wild-levels/{formeId}.json`.

Read a row narrowly:

- A forme with no row is not thereby absent from the game. The files leave out static, gift, trade and Grand Underground encounters, and the pairs of species and form that pkdex cannot map are left out (below).
- `minLevel` and `maxLevel` are the lowest minimum and the highest maximum over all the forme's slots in the file, across every area and every slot kind. Legends: Arceus includes alpha, space-time distortion and mass outbreak slots. It is not a level range that holds in one place.
- Brilliant Diamond and Shining Pearl read their own files (12 species only in Brilliant Diamond, 13 only in Shining Pearl). Legends: Z-A and Mega Dimension read `encounter_za` and the Hyperspace file `encounter_hyperspace_za`.
- **Scarlet and Violet** read one file, and so do The Teal Mask and The Indigo Disk. It has no split by version or DLC, and version exclusives appear both ways (Oranguru and Passimian each have 17 slots). The index is shipped for Scarlet and Violet as the same rows, with the `species-and-levels-shared` state: a row does not say the forme is in this version, and a forme may be in a DLC area only. The DLC games stay `none`, because splitting the file by location number would be a guess.
- A (species, form) pair is mapped to a pkdex forme through `tables/pkhex-formes.json` (and `tables/za-textport-formes.json` for the two Z-A files). A pair with no forme in the map (Unown letters, Burmy cloaks, Shellos and Gastrodon seas, Deerling and Sawsbuck seasons, Vivillon patterns, Flabébé, Floette and Florges colours, Minior cores and Tatsugiri's other colours, which pkdex holds as appearances or does not map) is left out and counted in the build report. Where one pair names several formes (Genesect's drives, Tatsugiri), only the species' default forme is that pair's.
- Not read: the Grand Underground files of Brilliant Diamond and Shining Pearl (the layout is the overworld one, but each file holds over 23,000 slots in 75 areas and nothing in it says how they apply, so what a level there means is not unambiguous), and the static, gift and trade encounters of every game, which are C# source and not files. Raid, outbreak and Pokemon GO files are not read.
- A game may hold both kinds of rows (ticket 111). Its coverage then stays `present` or `partial` and its `wildLevels` list is the file's summary beside its encounters: a forme can have a wild level row and no encounter, a forme with encounters can have no wild level row (a static or gift encounter), and the two level ranges can differ, because the file's range spans every slot of every area. Neither list replaces the other.
- PokeAPI is not overridden anywhere. Omega Ruby and Alpha Sapphire stay `partial` from PokeAPI, and no PKHeX value is added to their rows.

## XD table data

The `xd` group reads two exports of PekanMmd/Pokemon-XD-Code (the move table and the species table, GPL-2.0, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)). The table is XD's own value, so it wins over PokeAPI and `@pkmn` for XD, and each disagreement is an entry in `exceptions/history-conflicts.json` (37 today: the accuracy of 31 ordinary moves and 3 Shadow moves, where PokeAPI gives none; Shadow Panic's accuracy; Endure's priority; and Spit Up's power).

The species table fills, for XD: types, base stats, ability slots, catch rate, base experience, base friendship, gender ratio and growth rate. The move table fills the 18 Shadow moves' number, PP, flags, power, accuracy and priority at the top level and in `moveSnapshots`, and their critical hit ratio, stat changes and ailments where the move's effect number is one that ordinary moves share.

What the tables do not give stays a `no-source` marker:

- Colosseum has no table. The repository's Colosseum folder holds name lists, and the XD tables do not describe Colosseum, so no XD value is applied to it. Shadow Rush keeps PokeAPI's values and `no-source` markers there. The Colosseum fields Almar's Guides fills are below.
- XD's species table has no egg groups, hatch cycles, height or weight, and no item price. Those stay `no-source`.
- Four Shadow moves (Shadow End, Shadow Sky, Shadow Shed and Shadow Half) have effect numbers no ordinary move shares. Their effect fields come from Bulbapedia's one-line description of each move, held to the 14 Shadow moves whose effect number is read: `critRatio` stays `no-source`, since no description gives a ratio, no stat change, ailment, drain, heal, multi-hit or one-hit knockout is set, and Shadow End's `recoil` stays `no-source`, since the description gives no fraction. Bulbapedia is `community-compiled` and nothing of a higher tier checks these four. Shadow Sky's weather, Shadow Shed's screen removal and Shadow Half's half-HP loss have no field, so they are not in the data. Shadow Mist's evasion drop comes from the XD effects file, and Bulbapedia agrees. Number, PP, flags, power, accuracy and priority are filled for all five.
- The type chart for the Shadow type is not in the tables. The XD type table has 18 rows of 18 effectiveness values and no Shadow row or column. PKHeX has no type chart, and the TeamOrre XD decompilation holds no battle or type code. In the games a Shadow move's effect on a Pokémon depends on whether the Pokémon is a Shadow Pokémon, which a per-type chart cannot hold (for a Pokémon of two types it would multiply twice), so the cells stay `no-source` until a source supplies numbers and the model says how they combine.
- The Shadow type rule, from the Veekun Shadow type page (https://veekun.com/dex/types/shadow) and the Smogon Colosseum and XD mechanics guide (https://www.smogon.com/ingame/guides/colosseum_xd_mechanics_guide), with Serebii's XD Shadow attacks page (https://www.serebii.net/xd/shadow-attacks.shtml) as a cross-check: in XD a Shadow move is super effective against a Pokémon that is not a Shadow Pokémon and not very effective against a Shadow Pokémon, whatever its types, and in Colosseum Shadow Rush is neutral against everything. The sources give no multiplier table, so the 37 cells stay `no-source` and none is invented.
- The table has no field for the flags Metronome, Mimic and Sleep Talk, so a Shadow move's flags hold only the six it has.
- Waterfall has effect 0 and no effect chance in the table, where `@pkmn` gives it a 20% flinch in Generations 2 to 4. The build does not overlay ordinary moves' effects from the table, so Waterfall's flinch stays as `@pkmn` gives it.

## Colosseum and XD lists from Almar's Guides

The `colosseum` and `xd` groups read the Colosseum and XD list pages of Almar's Guides (almarsguides.com) for numbers only, as a `community-compiled` source ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-web-sources-for-colosseum-and-xd), [ADR 0006](./adr/0006-source-trust-tiers.md)). The site's terms forbid copying its text and design and say nothing about reading it by program; the user decided to keep it on 2026-12-10. It fills only a field that has no value, and it never overrides PokeAPI, `@pkmn` or Pokemon-XD-Code:

- Item buy prices for both games, from the item and TM lists (about 217 items per game). PokeAPI prices only a handful of items for these games. An item the list names with no price stays unpriced. The `item.price` markers of both groups fall from 10 to 0 in the fixture build.
- Colosseum base experience, base friendship and catch rate from its species list, which holds every species. Its values match PKHeX's Emerald table and XD's own tables where they overlap.
- The held item of a Shadow Pokémon in either game, where PokeAPI lists none for that species and game (Ariados with Silver Powder in Colosseum).

Where a value in the lists differs from what ships, the build warns, and `exceptions/history-conflicts.json` records it. The shipped value (PokeAPI's or `@pkmn`'s) stays: 31 Colosseum move accuracies, Spit Up's power and Shadow Rush's power. Colosseum's Shadow Rush has power 55 as shipped, and Almar's and the Smogon guide give 90. XD's is 55 in every source.

Not shipped, and left open:

- The Shadow Pokémon rosters of the two games (48 in Colosseum, 83 in XD): species, level, up to four moves, the moves each learns on purification, heart gauge and catch rate. `Encounter` and `WildLevel` have no place for them, and no new record type was added.
- A list is a table of every entry the site holds, so it never decides presence. The 17 Shadow moves other than Shadow Rush (PokeAPI lists them in Colosseum, and neither Almar's, Serebii nor the Smogon guide does) and the XD roster rows where Almar's and Altissimo disagree on a fourth Shadow move (10 rows, and Togepi's level, 25 or 30) are left as they are.
- Almar's lists for XD are read for items, TMs, Shadow moves and Shadow Pokémon, and for a sample of species and move pages as a check against the XD tables. They add nothing to XD species and moves.

## Legends: Arceus move values from Serebii and PKHeX

The `legends-arceus` group changes move values and no pinned `@pkmn` mod holds them. Two sources fill what they give ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-serebii-and-pkhex-for-legends-arceus-moves-user-decision), [ticket 106](../.plan/maps/all-generations/tickets/106-batch-c-legends-web-sources.md)):

- `pp` of all 177 moves from the PP table of PKHeX's `MoveInfo8a.cs` (`game-data`, numbers only).
- `power` and `accuracy` of 174 moves from Serebii's Legends: Arceus attacks page (`community-compiled`, `updates: manual`, numbers only). Its PP equals PKHeX's for 177 of 177 moves, its 177 moves are exactly the group's move roster, and the move mastery page repeats its power and accuracy for the 148 moves that have them. The build checks all three.

Spikes, Stealth Rock and Double Hit keep `no-source` power and accuracy: the page lists a category that differs from the shipped one (the first two are damaging attacks in this game, and the Double Hit row looks shifted), so the row is not read for that move. The moves' own pages repeat the list page (ticket 114), so the Double Hit row is not shifted: Serebii says the same twice, and a higher tier would have to settle it. The shipped category stays, and the three differences are in `exceptions/history-conflicts.json`.

`critRatio` of 150 of the 153 moves that had none, from each move's own Serebii page ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-legends-arceus-crit-ratio-from-the-per-move-pages-ticket-114), [ticket 114](../.plan/maps/all-generations/tickets/114-arceus-crit-ratio.md)). The page gives the base critical hit rate in percent, and `critRatio` is `@pkmn`'s stage plus one (1 is the base stage, 2 one stage up), so a rate of 4.17% reads as 1 and 12.5% as 2. A status move shows None and holds 1, as every status move does. The rule is checked against `@pkmn`'s Generation 8 value on the same page's Sword and Shield block (144 of 144) and against the shipped stage of every move whose rate is the same in both blocks (142 of 142), and a rate outside it fails the build. 148 moves keep their shipped value, so they have no overlay and no marker. Dragon Claw and X-Scissor read 12.5% (ratio 2) in this game, where Generation 8 and 9 hold 1. Spikes, Stealth Rock and Double Hit stay `no-source` for `critRatio`, as for power and accuracy: the page's category disagrees with the shipped one.

Effects from the effect sentences of Serebii's attacks pages and Bulbapedia's move list ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-legends-arceus-move-effects-from-serebii-and-bulbapedia-ticket-121), [ticket 121](../.plan/maps/all-generations/tickets/121-arceus-move-effects.md)): `ailments` of a move that names burn, paralysis, poison, frostbite or drowsy, as a status and a target with no chance, and an empty `ailments`, `statChanges`, `drain`, `recoil`, `heal` and `multihit` for a damaging move whose sentences name none. A value ships only where both sites list the move and agree (177 moves, no disagreement); a disagreement leaves the move `no-source`. The sentences give no stage count, fraction or chance, so the magnitudes of `statChanges`, `drain`, `recoil`, `heal` and `multihit`, and every ailment chance, stay `no-source`, as do the two moves the rule cannot read (Mystical Power and Spring-tide Storm) and every status-category move that names no status (a status move's sentence is its whole effect, so a field it does not name is unknown). Serebii's row must also have the shipped type and category, or the move reads no effect: Spikes, Stealth Rock and Double Hit stay `no-source`. `ohko` is empty on a move read unless a sentence says it knocks out in one hit; the rule has that pattern and a test, and the 177-move live read did not exercise it. PKHeX's move table does not hold them: `MoveInfo8a` holds only PP and a dummied-move bit set ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-pkhex-holds-no-legends-arceus-move-effect-numbers-ticket-132), [ticket 132](../.plan/maps/all-generations/tickets/132-arceus-effect-magnitudes-pkhex.md)).

Still `no-source` in this group: the fields above that the sentences cannot give. Not shipped, and open: the per-Pokémon drop items of the `itemscarried` page (`HeldItem` is a held item, and this game has none). Serebii's item pages hold effect text and locations only.

## Style values

`Move.styles` (ticket 123) holds the Agile style's power and the Strong style's power and accuracy of a Legends: Arceus move, in the `legends-arceus` history only ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-legends-arceus-style-values-ticket-123)). Of the 153 moves in that group, 150 ship styles (133 with power or accuracy values, 17 with the action time alone), 3 are `no-source` (Spikes, Stealth Rock and Double Hit, whose shipped power and accuracy are already `no-source`) and none is left without (a move whose Agile and Strong power are dashes and whose Strong accuracy equals the standard one still ships its action time). The counts follow the ticket 123 read and the 177 matching action time rows; the real build was not rerun.

- The speed values ship as `Move.styles.actionTime` (ticket 142): the user's Standard, Agile and Strong action time modifier and, for a move with a target, the target's Standard (also the Strong style's) and Agile one. A move whose Serebii table lists no target values (21 of the 177) has no `target`. They come from Bulbapedia's `Action speed` page and Serebii's Speed Value tables, which agree on all 177 moves on the revision read (4614232). Both are third-party compilations and no higher tier holds the numbers (PKHeX's `MoveInfo8a` has no such table, ticket 132), so every action time rests on those two pages alone.
- The Strong accuracy of a status move has no cross-check: Serebii's mastery page has no Power & Accuracy table for status moves, so seven of them (Dark Void, Hypnosis, Poison Gas, Poison Powder, Sleep Powder, Stun Spore, Thunder Wave) ship Bulbapedia's value alone, a `community-compiled` source with no higher tier to check it against.
- The Agile style's accuracy is the standard style's on Bulbapedia, whose Standard and Agile accuracy share one column (Serebii's table has no Agile accuracy column), so it has no field.
- A style value of a damaging move is checked three ways: Bulbapedia's Standard power and accuracy against the shipped values (power and accuracy come from Serebii's attacks page; PKHeX's Arceus table gives PP only, as read in ticket 132: the pinned `MoveInfo8a` holds the PP array and the dummied moves, no power, accuracy or effects), and its Agile power, Strong power and Strong accuracy against Serebii. Serebii's Strong accuracy of 0 (Struggle) is no value and is skipped, so that move's Strong accuracy (Struggle, the one move on the revision read) is Bulbapedia's alone with no higher-tier check, and 101 reads as never missing (`always`). On the revision read (4682828), every one of the 148 moves with a Serebii table agrees with Bulbapedia.

## Wild held items and zones from Serebii (batch D)

Serebii's lists add wild held items for six games and a zone record for two ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-encounters-and-held-items-batch-d), [ticket 107](../.plan/maps/all-generations/tickets/107-batch-d-encounter-and-held-item-sources.md), [ticket 108](../.plan/maps/all-generations/tickets/108-wild-zone-record.md)). Numbers and ids only, `community-compiled`, `updates: manual`.

- Brilliant Diamond and Shining Pearl: 179 rows each. The page lists 10 species with the same item in both slots at 90%, which PKHeX's item slots (50% and 5%) do not confirm, so those rows are left out. Scarlet and Violet: 40 rows each, with Oricorio left out. Scarlet and Violet have no second source.
- Sword and Shield: 226 rows each (208 formes), from one Serebii page of 217 rows ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-sword-and-shield-wild-held-items-from-serebii-ticket-115), [ticket 115](../.plan/maps/all-generations/tickets/115-swsh-wild-held-items.md)). The page marks the Alolan and Galarian forms by icon, and eleven rows go to their own formes. The rows are checked against PKHeX's Galar table, which has three item slots (50%, 5% and 100%): 208 of 217 rows agree on item count, chances and item. Nine species (Lapras, Snorlax, Mew, Shuckle, Miltank, Celebi, Jirachi, Munchlax and Volcarona) carry one item in two slots, the page lists 100% for them and the table does not confirm it, so they have no row. The page has no DLC species and no DLC row, so The Isle of Armor and The Crown Tundra stay `not-in-sources`. A forme with no row is not thereby item-less.
- `WildZone` holds the zone each forme appears in for Legends: Z-A (20 zones, 171 species) and Legends: Arceus (5 areas, 148 species): 450 rows for 291 formes. It has no rates, levels, times or conditions. Vivillon in two Z-A zones is left out, as its pattern formes cannot be placed from the page.
- `Drop` and `DropTier` hold what Legends: Arceus Pokémon drop after a battle, which are not held items: 894 rows for 224 formes (with Alpha rows apart) and 19 tier rows for the Grit materials, from Serebii's items carried page alone (`community-compiled`, [ticket 120](../.plan/maps/all-generations/tickets/120-arceus-drop-record.md)). The chance is a whole percent. No second source checks a row: PKHeX has no drop table, so the build checks the page's shape, the forme join and the roster only. 26 materials of the Hisuian items (apricorns, mushrooms and the like) ship as item records from `tables/drop-materials.json` (ticket 131), so every `Drop.item`, `DropTier.item` and `EffortLevelRules.grit[].item` names an item `items.get` knows. Such a record holds the name (read against PKHeX's item names) and `introducedIn` 8, and no other field: no effect text, no price and no sprite (each is on the sprite-gap list). The record's mechanics fields (fling, natural gift) carry the same markers as any item of that game. The 26 are not in the legends-arceus presence of `items`, as no source lists the items of that group.
- Brilliant Diamond and Shining Pearl route pages: built from Bulbapedia, not Serebii (see [BDSP encounter rows](#bdsp-encounter-rows)). Not used: pokemondb's Paldea pages (its terms say no), the Hematite sheet and PowerPyx.

## BDSP encounter rows

Brilliant Diamond and Shining Pearl have encounter rows from Bulbapedia's route pages (88 pages that use `Template:Catch/entrybdsp`, read through the MediaWiki API, [ADR 0005](./adr/0005-raw-game-data-sources.md), ticket 127). Both games are `partial` with `wildLevels` `own`: the rows below sit beside the PKHeX wild level index. The source is `community-compiled`, PKHeX is the higher tier.

- A row ships when Bulbapedia and PKHeX agree: the species is in the game's wild file and the row's levels lie inside the file's range for it. A row PKHeX does not back is dropped and counted in the build report (`bdsp:left-out`), with no conflict entry, because PKHeX's range spans every area and cannot say that a level is wrong, only that it is outside the game.
- Shipped: walking and cave rows (`walk`), `surf`, the three rods, and Poké Radar (`walk` with `radar-on`) and swarm (`walk` with `swarm-yes`) rows. Three morning, day and night rates that differ become one row for each time with a rate above zero. A level list ("22, 24") ships as its lowest to highest level, so `minLevel` and `maxLevel` bound the levels a row can have and a level between the listed ones (23) may not occur in the game.
- Not shipped: the Grand Underground pages (their rates read "Varies"), forms, gifts, trades, eggs, the Honey Tree, fossils and Backlot rows, rows whose rate is no whole percent, the Great Marsh's daily rates (3 in 32, a section that has no area), the 18 Grand Underground biome caves, and the pages that list a place without floors or rooms while PokeAPI splits it by floor or room (Lake Verity, Snowpoint Temple, Solaceon Ruins, Oreburgh Mine, Old Chateau, Maniac Tunnel), as a row copied to every floor would place a Pokémon where the page does not. The towns with one row (Oreburgh City, Floaroma Town, Snowpoint City, Eterna Condominiums) have no matching area. Each is counted in the report.
- A rate is the page's percent as printed. Where a page lists a special tile beside the ordinary one (Feebas on Mount Coronet B1F) the two rates sum past 100 and the build's `encounter-rate-sum` warning names the group.
- The Poké Radar and swarm rows carry their condition. Any other note on a row is not read. Bulbapedia's page for a route can change without notice, so a refresh can change rows.

## Wild place rows

Scarlet, Violet, The Teal Mask and The Indigo Disk have `WildPlace` rows ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-species-by-place-for-scarlet-violet-and-the-dlc-ticket-113), [schema](./schema/wild-place.md)). They are species by place, not encounters, and the games' `encounterCoverage.status` is unchanged.

- 5,827 rows for 554 formes from 75 area pages of Serebii's Pokéarth maps (50 for Paldea, 18 for Kitakami, 7 for the Terarium): 4,589 `wild`, 1,018 `fixed` and 220 `tera`. Scarlet has 1,610 rows, Violet 1,622, The Teal Mask 870 and 873, The Indigo Disk 426 each.
- A row has a PokeAPI location and no area (PokeAPI has none for these places), and no method, rate, time or condition. Only a `fixed` spawn and a `tera` battle have a level, one level each. A fixed spawn that the page shows at two levels (Kitakami's early and post-game sets) has two rows, and the page does not say which is which.
- The page does not split a wild list by version. The map's own Scarlet-only and Violet-only layers do, and 19 (Paldea) or 2 (Kitakami and Terarium) national numbers of each version are exclusive there. A Pokémon in no such layer has a row for both games of the map, which may over-state a place where only one version has it.
- A forme with no row is not thereby absent from a place. The lists are one site's reading of the games. PKHeX's Paldea wild file is the higher tier: 13 formes the pages list as wild at a place and the file lacks (Cacturne, Dragonite, Haxorus, Hippowdon, Magnezone, Malamar, Sandaconda, Snorlax, Spiritomb, Swanna, Toxapex, Tsareena and Vikavolt) have no `wild` row there. The file has no static encounters, so `fixed` and `tera` rows are not checked against it.
- Cosmetic looks (Deerling and Sawsbuck seasons, Shellos and Gastrodon seas, the Meteor Form colours of Minior, Scatterbug and Spewpa patterns) are one forme in pkdex and give one row. Vivillon's Fancy Pattern has its own forme.
- Not read: the seven pages the maps list that have no PokeAPI location (the Great Crater of Paldea, the Zero Gate, Research Stations 1 to 4 and Blueberry Academy). Trainers, items, Gimmighoul and raid dens on the pages are not read.

## Rules with no field (batch E)

These rules explain gaps that stay `no-source` or have no field. They are rules read by hand from the pages named, not data pkdex ships, and each page is one source with no higher-tier check unless said ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-10-history-champions-and-rules-batch-e), [ticket 109](../.plan/maps/all-generations/tickets/109-batch-e-history-champions-rules.md)).

- Generations 1 and 2, stat experience (Smogon's "All About Stats, Training, and Breeding in RBY / GSC", https://www.smogon.com/ingame/guides/rby_gsc_stats). These games have no effort yield per species. Defeating a Pokémon adds its base stats to the winner's stat experience, stat by stat (Special takes the defeated species' Special Attack in Generation 2), with a cap of 65535 per stat. The stat bonus is `floor((sqrt(statExp - 1) + 1) / 4)` and is added in the stat formula (`floor(((base + DV) * 2 + bonus) * level / 100) + 5`, or `+ level + 10` for HP). Vitamins add 2560 up to 25600, and Pokérus doubles the gain in Generation 2. So the yield of a species is its base stats, and a per-species yield field for Red, Blue, Yellow, Gold, Silver and Crystal stays `no-source` ([mechanics](./schema/version-group.md) says `effortYield` is `not-in-sources` there).
- Legends: Arceus, effort levels. The rules ship as a record, `dex.effortLevels`; the stat formula and what the record leaves out are in [Effort level rules](#effort-level-rules). Serebii's effort level page, read by hand for this batch, said three things that Bulbapedia and PKHeX do not: that IVs do not affect stats, that an effort level adds a fixed amount from 0 to 25, and that the IV bands overlap at 20. All three were wrong and are not repeated. `evYield` for Legends: Arceus stays `no-source`.
- Let's Go, awakening values (Serebii, https://www.serebii.net/letsgopikachueevee/stats.shtml and `candy.shtml`). Effort values are gone. Each awakening value (AV) is one stat point at any level, up to 200 per stat. Candy raises AVs: regular candy up to 50 AVs (level 1 and above), L candy up to 100 (level 30 and above), XL candy up to 200 (level 60 and above), and species candy up to 200 at any level. A Pokémon's happiness adds up to 10% to its stats in ten steps, starting at happiness 26 and rising by about 25.5 per step. Awakening values belong to the individual Pokémon, so there is no per-species field, and `evYield` for Let's Go stays `no-source`.
- Japanese Blue (`blue-japan`) and `@pkmn/mods` `gen1jpn` (0.11.2, read again). The mod's own description is "Generation 1 with Japanese battle mechanics" and its Substitute hint says "In the Japanese versions of Gen 1". It does not name Red, Green or Blue, and it does not separate them. It holds two move overrides (Blizzard's freeze chance 30%, Swift's accuracy 100) and code (Substitute against draining and status moves, an invulnerability rule, a rule set for the 1997 Nintendo Cup), and no species, ability, item or learnset table (its formats are Generation 1 formats). pkdex reads the two move values for `red-green-japan` only, as ticket 004 decided, and Blizzard's `effect` text still says 10% there because the mod carries no text. `blue-japan` takes the Generation 1 values, so Japanese Blue's Blizzard and Swift are unverified rather than known to match Red and Green. The mod's code is not read.
- Champions, moves and PP (tickets 117 and 118, [ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-12-pokémon-champions-pp-and-abilities-from-serebii-tickets-117-and-118)). Champions PP is Serebii's usable moves page (`community-compiled`), which equals the `@pkmn` Champions mod's own PP rule (cut a base PP above 20 to 20, then 5, 10, 15 and 20 become 8, 12, 16 and 20) on all 520 listed moves. 427 of the 525 Champions roster moves have a `history.champions.pp` overlay; the five roster moves the page does not list (Forest's Curse, King's Shield, Power Shift, Soft-Boiled, Spore) take the rule's value. Crush Grip (120) and Hard Press (100) have a fixed power on the page and none in the shipped data, which stays (two entries in `exceptions/history-conflicts.json`).
- Champions, abilities and items. Both sources that can be read agree on the count: Serebii's 254 species pages list 228 distinct abilities, the `@pkmn` mod's carriers are the same 228, and each species has the same set in both (254 of 254). That is neither the 315 of op.gg nor the 215 of dittobase, which may not be read. The 90 abilities no Champions Pokémon carries stay `unknown`: no source lists one, and a list of what species carry is not a statement that the game lacks the ability. Serebii's Champions item page prices items in Victory Points, which has no field; the two `item.price` markers of Champions are TM01 and TM02, which the page does not list. Gift Pokémon (species, ability, nature, stat points, moves) have no record.
- veekun's move and ability changelogs equal PokeAPI's tables (196 of 197 move rows identical, the other is a wrong PP of Mind Reader, and 52 of 52 ability rows identical), so they add nothing. An ability changelog row is an ability and the version group it changed in, with the change as prose, so there is no value to fill. Carrying "changed in this group" as a bare fact would be a new field, and none was added.

## Effort level rules

`effort-levels.json` holds the effort level rules of Legends: Arceus ([schema](./schema/effort-level-rules.md)): the starting level by IV, the Grit items and the stat multiplier of each level. Legends: Arceus has no effort values: a stat has an effort level from 0 to 10 instead. Sources: Bulbapedia's Effort level and Grit pages, read through its API as `community-compiled` ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-bulbapedia-through-its-api-for-gaps-nothing-else-fills)), and PKHeX's `IGanbaru.cs` at the pinned commit, which is `game-data`.

- Cross-checks. The multiplier of each level, the IV thresholds of the starting level (31 gives 3, 26 to 30 gives 2, 20 to 25 gives 1, below 20 gives 0) and the highest level (10) are the same on both sources, and the build fails if they differ. The Grit bands (Grit Dust 0 to 2, Grit Gravel 3 to 5, Grit Pebble 6 to 8, Grit Rock 9, where a use adds one level) are on Bulbapedia only: PKHeX holds no item band. The Effort level page and the Grit page state the same bands, and the build checks that, but they are one wiki and not a higher tier.
- The stat formula has no field. For each stat the game computes the usual stat first (HP as `floor((level / 100 + 1) * base + level)`, any other stat as `floor((level / 50 + 1) * base / 1.5)` with the nature applied) and then adds an effort level bonus to it: `round((sqrt(base) * multiplier + level) / 2.5)`, rounded half up, where `multiplier` is the entry of the record at the stat's effort level. The bonus is added to HP and to every other stat, after the nature. The Pokémon's IVs act only through the starting level, and a stat that is hyper trained counts as IV 31. Bulbapedia and PKHeX (`PA8.GetGanbaruStat`, `GetStatHp` and `GetStat` in `PA8.cs` at the pinned commit) give the same formula. That was checked by hand when the record was added (the lines read and the pinned file hashes are in `.plan/maps/all-generations/assets/124-pkhex-effort-formula-check.md`): the build reads only `IGanbaru.cs` of PKHeX, not `PA8.cs`, and the extractor guards only the page's effort level bonus fraction and its `+ ELB` term, and fails if either changes. The base formulas are not guarded. pkdex ships base stats and no calculated stats.
- A stat's level is its starting level plus the Grit items used on it, up to 10. There is no per-species effort data, and the record has no state of a Pokémon: which level a stat has is the player's.
- How Grit items are obtained and what they cost are not in the record. The materials that wild Pokémon drop are in the wild held items section.
- No other game has effort levels. The other games keep their own training values (effort values, the stat experience of Generations 1 and 2, the awakening values of Let's Go), described above, and `evYield` for Legends: Arceus stays `no-source`.

## Status condition rules with no field

`status-conditions.json` holds the numbers of frostbite and drowsy ([schema](./schema/status-condition.md)). Its one source is Bulbapedia's Status condition page, read through its API as `community-compiled` ([ADR 0005](./adr/0005-raw-game-data-sources.md#update-2026-12-14-bulbapedia-through-its-api-for-gaps-nothing-else-fills)). No higher tier states these rules (`@pkmn/sim`'s `gen8legends` mod defines neither status, and the `gen9legends` mod pkdex reads for Z-A holds only species, learnsets and scripts, with no status condition), so no value is cross-checked. These rules have no field. Each is a fact of the page's revision 4680223, read on 2026-12-14 and not copied into shipped data; the extractor reads only the numbers above:

- Snow. In Legends: Arceus, moves that may inflict frostbite are more likely to do so in snow, and a drowsy Pokémon is more likely to fail to act in snow. The page gives no chance, so none ships.
- Cures by move. Flame Wheel and Flare Blitz cure the user's frostbite. Spark, Volt Tackle and Wild Charge cure the user's drowsiness. Rest makes the user drowsy for four turns.
- Frostbite also reverts Shaymin's Sky Forme to its Land Forme, as freeze does.
- Drowsy in Legends: Arceus works like paralysis: the Pokémon may be unable to move, and `mayFailToAct` holds no chance. The `damageTaken` of 1.33 is the page's figure, not a rounded game constant.
- Drowsy in Legends: Z-A has no damage change. It doubles the length of the Pokémon's attack cooldowns, and the cooldown of each move has no field here (see ticket 126).
- Mega Dimension is a Legends: Z-A DLC group. The page names only Legends: Z-A, so the Z-A drowsy rule lists `legends-za` alone. A reader resolves `mega-dimension` to the base game's rule, as it does for learnsets.
- The mainline status of Yawn is also called drowsy on the page. It is not this record: it is a volatile status that puts the target to sleep at the end of the next turn.

## pret disassembly data

Gold, Silver, Crystal, Emerald, FireRed and LeafGreen (and Red and Blue) read the base data of pret's pokered, pokegold, pokecrystal, pokeemerald and pokefirered (no licence file, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)). The build reads the assembly and C data tables into numbers and keeps no name or text. pokeyellow, pokeruby and pokesapphire are not read, so Yellow and Ruby and Sapphire take PKHeX only, and Red/Green (Japan) and Blue (Japan) have no disassembly at all.

The tables repeat what the PKHeX personal tables hold for the same game, and the build compares every shared value with them (types, base stats, catch rate, base experience, growth rate, gender ratio, hatch cycles, egg groups, friendship, effort yield and ability slots) and fails on a disagreement that `exceptions/history-conflicts.json` does not record. There is none today. What pret adds that no other source has:

- Generation 2's wild held items, for Gold, Silver and Crystal: PokeAPI has no rows for them. Each species has two item slots. The engine holds nothing 75% of the time, Item 1 23% and Item 2 2% (25% when both slots hold one item). Snorlax, Ho-Oh and Lugia hold Item 1 in their one-off battles whatever the roll, so their rows show the general chance. Mewtwo's Berserk Gene has no pkdex item and gives no row. Gold and Silver read one table, as pokegold builds both from it.
- Generation 2's base friendship: the engine gives every new Pokémon the same constant (70), so `baseFriendship` for Gold and Silver and for Crystal is 70. The base data's two unlabelled bytes are not friendship (they hold 100 and 5 for every species) and are not read.

Generation 3's wild held items are compared with PokeAPI's rows for Emerald, FireRed and LeafGreen and agree in every row. They are not read as values.

What stays a `no-source` marker, and why:

- Gold, Silver and Crystal base data hold no effort yield: those games use stat experience, which the defeated species' base stats give by rule and no table holds. The same is true of Red and Blue.
- The Deoxys row of Emerald, FireRed and LeafGreen holds the Normal forme's stats while the cartridge uses another forme, so it is not read (the PKHeX map treats its row the same way).
- Anything a table does not hold: Generation 1 has no gender, friendship, hatch cycles or egg groups, and Generation 2's height and weight are in imperial units in the English games and are not read.
- Item prices. The five repositories hold a price table (`prices.asm`, `attributes.asm`, `items.h`, `items.json`), and none is read. The tables give an item's base price, and `price.buy` means the price in a shop, absent where no shop sells the item. PokeAPI's buy prices equal the tables' on 25 of 25 rows, but 23 items PokeAPI marks as not sold (Premier Ball, TM01 in four of the games, the apricorn balls and others) have a nonzero table price, so filling `buy` from the tables would price items no shop sells. A sold-or-not rule needs the shop tables as well ([ticket 110](../.plan/maps/all-generations/tickets/110-pret-item-prices.md)). Generation 2's tables hold `$9999` on 38 entries for items the game never sells.

## Side-game inferred fields

A side game is a version group whose values the main data for its generation does not describe. Where no source gives such a group its own value for a history field, the value is inferred from the group's generation, so it may not match the game. The table lists, per side game, the fields a source of the group supplies (the keys of the group's `granularity` map in [version-groups.json](./schema/version-group.md)), and the other fields, whose values are inferred from the generation. The last column names the fields among those where at least one record holds a [missing marker](./schema/overlay.md) for the group, or where no source covers the presence kind. Such a field is inferred only for the records that carry no marker: the marker says no value exists or no source has one, so it is not a generation value. Mega Dimension, a DLC group of Legends: Z-A, follows the same rule.

<!-- generated:begin side-game-fields -->
| Side game | Fields from its own source | Fields inferred from the generation | Of those, fields a record marks missing or no source covers |
|---|---|---|---|
| `colosseum` | `item.price`, `presence.moves` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.baseStats`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `forme.types`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.critRatio`, `move.drain`, `move.effect`, `move.flags`, `move.heal`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.priority`, `move.recoil`, `move.shortEffect`, `move.statChanges`, `move.target`, `move.type`, `presence.abilities`, `presence.formes`, `presence.items`, `species.eggGroups`, `type.damageTaken` | `forme.abilities`, `forme.hiddenAbilityUnreleased`, `item.fling`, `move.power`, `presence.formes`, `presence.items`, `species.eggGroups`, `type.damageTaken` |
| `xd` | `item.price`, `presence.moves` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.baseStats`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `forme.types`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.critRatio`, `move.drain`, `move.effect`, `move.flags`, `move.heal`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.priority`, `move.recoil`, `move.shortEffect`, `move.statChanges`, `move.target`, `move.type`, `presence.abilities`, `presence.formes`, `presence.items`, `species.eggGroups`, `type.damageTaken` | `forme.abilities`, `forme.hiddenAbilityUnreleased`, `item.fling`, `move.power`, `presence.formes`, `presence.items`, `species.eggGroups`, `type.damageTaken` |
| `lets-go-pikachu-lets-go-eevee` | `item.price`, `move.effect`, `move.flags`, `move.power`, `move.pp`, `move.priority`, `move.shortEffect`, `presence.abilities`, `presence.formes`, `presence.moves` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.baseStats`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `forme.types`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.critRatio`, `move.drain`, `move.heal`, `move.multihit`, `move.ohko`, `move.recoil`, `move.statChanges`, `move.target`, `move.type`, `presence.items`, `species.eggGroups`, `type.damageTaken` | `forme.abilities`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `item.fling`, `presence.items`, `species.eggGroups` |
| `brilliant-diamond-shining-pearl` | `item.price`, `move.flags`, `presence.abilities`, `presence.formes`, `presence.items`, `presence.moves` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.baseStats`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `forme.types`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.critRatio`, `move.drain`, `move.effect`, `move.heal`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.priority`, `move.recoil`, `move.shortEffect`, `move.statChanges`, `move.target`, `move.type`, `species.eggGroups`, `type.damageTaken` | `item.effect`, `item.shortEffect` |
| `legends-arceus` | `forme.baseStats`, `item.price`, `presence.formes`, `presence.moves` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `forme.types`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.critRatio`, `move.drain`, `move.effect`, `move.flags`, `move.heal`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.priority`, `move.recoil`, `move.shortEffect`, `move.statChanges`, `move.target`, `move.type`, `presence.abilities`, `presence.items`, `species.eggGroups`, `type.damageTaken` | `forme.abilities`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `item.effect`, `item.fling`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.critRatio`, `move.drain`, `move.effect`, `move.heal`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.recoil`, `move.shortEffect`, `move.statChanges`, `presence.abilities`, `presence.items`, `species.eggGroups` |
| `legends-za` | `forme.baseStats`, `item.price`, `presence.formes`, `presence.moves` | `ability.effect`, `ability.flags`, `ability.shortEffect`, `forme.abilities`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `forme.types`, `item.effect`, `item.fling`, `item.naturalGift`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.category`, `move.critRatio`, `move.drain`, `move.effect`, `move.flags`, `move.heal`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.priority`, `move.recoil`, `move.shortEffect`, `move.statChanges`, `move.target`, `move.type`, `presence.abilities`, `presence.items`, `species.eggGroups`, `type.damageTaken` | `forme.abilities`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `item.fling`, `move.accuracy`, `move.ailments`, `move.critRatio`, `move.drain`, `move.effect`, `move.heal`, `move.multihit`, `move.ohko`, `move.power`, `move.pp`, `move.recoil`, `move.shortEffect`, `move.statChanges`, `move.type`, `presence.abilities`, `presence.items`, `species.eggGroups` |
| `champions` | `ability.effect`, `ability.shortEffect`, `item.shortEffect`, `move.accuracy`, `move.ailments`, `move.effect`, `move.flags`, `move.power`, `move.pp`, `move.shortEffect`, `move.statChanges`, `move.target`, `move.type`, `presence.abilities`, `presence.formes`, `presence.items`, `presence.moves` | `ability.flags`, `forme.abilities`, `forme.baseStats`, `forme.evYield`, `forme.hiddenAbilityUnreleased`, `forme.types`, `item.effect`, `item.fling`, `item.naturalGift`, `item.price`, `move.category`, `move.critRatio`, `move.drain`, `move.heal`, `move.multihit`, `move.ohko`, `move.priority`, `move.recoil`, `species.eggGroups`, `type.damageTaken` | `item.price` |
<!-- generated:end side-game-fields -->

## DLC item prices (ticket 116, not filled)

The Isle of Armor, The Crown Tundra, The Teal Mask and The Indigo Disk each have 14 `price` values marked `no-source` (56 in all): the 12 Poké Balls PokeAPI prices in the base game, and TM01 and TM02. PokeAPI has no price row for any of the four DLC version groups, so the fill the survey proposed, that a DLC shop prices an item as its base game does, has no evidence to check it against. The comparison the task asked for, DLC against base wherever both are known in PokeAPI, has no pair (0 of 0). No inheritance rule was added, and no price is guessed ([ticket 116](../.plan/maps/all-generations/tickets/116-dlc-item-prices.md), [report](../.plan/maps/all-generations/assets/serebii-fills-report.md)).

Two things make a rule unsafe without a source. The base game of a DLC is its own group, not the snapshot: Sword and Shield and Scarlet and Violet disagree on the sell price of all 12 Poké Balls both price (the Sword and Shield sell price is twice the Scarlet and Violet one, for example 400 against 200 for the Ultra Ball), so a DLC would have to take its own base game's row. The only DLC and base pair that exists in the data, Mega Dimension against Legends: Z-A, is a different game, and it agrees on all 12 buy prices (the Z-A dump against PokeAPI) without a sell price. That is a hint and not a proof for the other four. The decision is open: either name the base group of each DLC group and accept the rule, or find a source that prices the DLC shops.

## Absent values

A required field can be absent only through an entry in the exceptions list. Optional fields that upstream does not supply are omitted, never `null`. Each group below lists a count and at most five example IDs.

<!-- generated:begin absent-values -->
| Type | Field | Count | Reason | Examples |
|---|---|---|---|---|
| forme | `baseExperience` | 49 | PokeAPI and @pkmn have no base experience for the Legends: Z-A mega, and the za-textport dump holds only an addend to it, not the value. | `absol-mega-z`, `barbaracle-mega`, `baxcalibur-mega`, `chandelure-mega`, `chesnaught-mega`, and 44 more |
| forme | `baseExperience` | 4 | PokeAPI has no EV yield or base experience for the Ogerpon Terastal forme. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| forme | `evYield` | 49 | PokeAPI and @pkmn have no EV yield for the Legends: Z-A mega. The za-textport dump gives it, and the build fills it after this check. | `absol-mega-z`, `barbaracle-mega`, `baxcalibur-mega`, `chandelure-mega`, `chesnaught-mega`, and 44 more |
| forme | `evYield` | 4 | PokeAPI has no EV yield or base experience for the Ogerpon Terastal forme. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| forme | `height` | 4 | PokeAPI has no height for the Ogerpon Terastal forme, and @pkmn has no height. | `ogerpon-cornerstone-tera`, `ogerpon-hearthflame-tera`, `ogerpon-teal-tera`, `ogerpon-wellspring-tera` |
| forme | `weight` | 1 | PokeAPI and @pkmn give Eternatus-Eternamax no weight. | `eternatus-eternamax` |
| item | `introducedIn` | 1 | PokeAPI row 543 has no game indices and @pkmn has no Oak's Parcel. | `oaks-parcel` |
| item | `introducedIn` | 1 | PokeAPI-only row 2278 has no game indices and no @pkmn entry. | `hopo-berry` |
| item | `name` | 1 | PokeAPI-only row 2278 has no English name and @pkmn has no Hopo Berry. | `hopo-berry` |
| pokedex | `introducedIn` | 1 | The National Dex belongs to no PokeAPI version group, so no generation gives its introducedIn. | `national` |
<!-- generated:end absent-values -->

## Text redactions

Some upstream prose is verbatim game text that pkdex does not redistribute. A redaction removes the field from the record. See [NOTICE](../NOTICE).

<!-- generated:begin text-redactions -->
| Record | Field | Reason |
|---|---|---|
| item `master-ball` | `effect` | @pkmn desc is verbatim game text. |
| item `master-ball` | `shortEffect` | @pkmn shortDesc is verbatim game text. |
<!-- generated:end text-redactions -->

## Pokédex coverage

Each version group carries `pokedexCoverage`: `present`, `no-dex` or `not-in-sources`. Groups that are not `present` are listed here.

<!-- generated:begin pokedex-coverage -->
| Version group | `pokedexCoverage` | Reason | Citation |
|---|---|---|---|
| `colosseum` | `no-dex` | Pokémon Colosseum has no Pokédex. PokeAPI lists no pokedex for the version group. | https://pokeapi.co/api/v2/version-group/colosseum (pokedexes is empty) |
| `xd` | `no-dex` | Pokémon XD: Gale of Darkness has no Pokédex. PokeAPI lists no pokedex for the version group. | https://pokeapi.co/api/v2/version-group/xd (pokedexes is empty) |
<!-- generated:end pokedex-coverage -->
