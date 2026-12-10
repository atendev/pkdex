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

PokeAPI does not cover every game completely. A game's encounter block carries a `coverage` status: `present`, `partial` or `none`. Read it before you treat an empty list as "not found here". Each `partial` gap cites the PokeAPI issue that tracks it, and `none` reads "zero rows in PokeAPI".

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
| `brilliant-diamond` | `none` | zero rows in PokeAPI |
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
| `legends-arceus` | `none` | zero rows in PokeAPI<br>PokeAPI has no Hisui encounter data. ([PokeAPI/pokeapi#1017](https://github.com/PokeAPI/pokeapi/issues/1017)) |
| `legends-za` | `none` | zero rows in PokeAPI |
| `lets-go-eevee` | `present` | - |
| `lets-go-pikachu` | `present` | - |
| `mega-dimension` | `none` | zero rows in PokeAPI |
| `moon` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `omega-ruby` | `partial` | PokeAPI lists 526 rows against 1.5k to 4k for neighbouring games, and the backfill is still under way upstream. Upstream pull request #1542 adds the surfing and fishing encounters. ([PokeAPI/pokeapi#1542](https://github.com/PokeAPI/pokeapi/issues/1542))<br>Upstream pull request #1732 adds the Routes 101 to 110 encounters (2026-11-20). Other areas may still be missing. ([PokeAPI/pokeapi#1732](https://github.com/PokeAPI/pokeapi/issues/1732)) |
| `pearl` | `present` | - |
| `platinum` | `present` | - |
| `red` | `present` | - |
| `red-japan` | `present` | - |
| `ruby` | `present` | - |
| `sapphire` | `present` | - |
| `scarlet` | `none` | zero rows in PokeAPI |
| `shield` | `present` | - |
| `shining-pearl` | `none` | zero rows in PokeAPI |
| `silver` | `present` | - |
| `soulsilver` | `present` | - |
| `sun` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `sword` | `present` | - |
| `the-crown-tundra-shield` | `present` | - |
| `the-crown-tundra-sword` | `present` | - |
| `the-indigo-disk-scarlet` | `none` | zero rows in PokeAPI |
| `the-indigo-disk-violet` | `none` | zero rows in PokeAPI |
| `the-isle-of-armor-shield` | `present` | - |
| `the-isle-of-armor-sword` | `present` | - |
| `the-teal-mask-scarlet` | `none` | zero rows in PokeAPI |
| `the-teal-mask-violet` | `none` | zero rows in PokeAPI |
| `ultra-moon` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `ultra-sun` | `present` | Shaking-grass encounters are missing. ([PokeAPI/pokeapi#1454](https://github.com/PokeAPI/pokeapi/issues/1454)) |
| `violet` | `none` | zero rows in PokeAPI |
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
| item | 14 | No PokeAPI sprite exists for this item, or the item has no PokeAPI row. | `berry`, `bitter-berry`, `burnt-berry`, `gold-berry`, `ice-berry`, and 9 more |
<!-- generated:end sprite-gaps -->

## Game mechanics

Each version group carries `mechanics`: which of nine mechanics its games have. `not-in-sources` means no source pkdex reads shows the state, which is not the same as `absent`. The citation of each state is in `tables/mechanics.json`.

Some mechanics of one game have no field, because no source pkdex reads supplies their data:

- Legends: Arceus: Strong and Agile styles, effort levels, frostbite and drowsy.
- Legends: Z-A and Mega Dimension: move cooldowns.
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
- The four Tapus' hidden ability (Telepathy) shows in Sun and Moon and Ultra Sun and Ultra Moon because the table holds it. It was not obtainable in those games, and `hiddenAbilityUnreleased` is not set from the table.

## XD table data

The `xd` group reads two exports of PekanMmd/Pokemon-XD-Code (the move table and the species table, GPL-2.0, numbers only: see [ADR 0005](./adr/0005-raw-game-data-sources.md)). The table is XD's own value, so it wins over PokeAPI and `@pkmn` for XD, and each disagreement is an entry in `exceptions/history-conflicts.json` (37 today: the accuracy of 31 ordinary moves and 3 Shadow moves, where PokeAPI gives none; Shadow Panic's accuracy; Endure's priority; and Spit Up's power).

The species table fills, for XD: types, base stats, ability slots, catch rate, base experience, base friendship, gender ratio and growth rate. The move table fills the 18 Shadow moves' number, PP, flags, power, accuracy and priority at the top level and in `moveSnapshots`, and their critical hit ratio, stat changes and ailments where the move's effect number is one that ordinary moves share.

What the tables do not give stays a `no-source` marker:

- Colosseum has no table. The repository's Colosseum folder holds name lists, and the XD tables do not describe Colosseum, so no XD value is applied to it. Shadow Rush keeps PokeAPI's values and `no-source` markers there.
- XD's species table has no egg groups, hatch cycles, height or weight, and no item price. Those stay `no-source`.
- Five Shadow moves (Shadow End, Shadow Sky, Shadow Mist, Shadow Shed and Shadow Half) have effect numbers no ordinary move shares, so their effect fields (critical hit ratio, stat changes, ailments, drain, recoil, heal, multi-hit and one-hit knockout) stay `no-source`. Their number, PP, flags, power, accuracy and priority are filled.
- The type chart for the Shadow type is not in the tables.
- The table has no field for the flags Metronome, Mimic and Sleep Talk, so a Shadow move's flags hold only the six it has.
- Waterfall has effect 0 and no effect chance in the table, where `@pkmn` gives it a 20% flinch in Generations 2 to 4. The build does not overlay ordinary moves' effects from the table, so Waterfall's flinch stays as `@pkmn` gives it.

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
