# pkdex

pkdex is a Pokémon data package. Its records describe Pokémon as the games and the battle simulator define them, so the words here follow the games and @pkmn (Showdown) where those agree.

## Creatures

**Species**:
One National Pokédex entry, such as Raichu. It holds what is true of every variant: dex number, name, category, catch rate, growth rate, egg groups, hatch cycles, base friendship, gender ratio, Pokédex flavor text and species tags.
_Avoid_: Pokémon (as a record name), base forme, dex entry

**Forme**:
One concrete variant of a species that @pkmn models as its own non-cosmetic entry, such as Raichu, Alolan Raichu or Mega Venusaur. It holds types, base stats, abilities, height, weight, EV yield and base experience, and every forme holds all of them.
_Avoid_: form, pokemon, variant

**Default forme**:
The one forme a species takes when nothing has changed it, such as Giratina (Altered). Every species has exactly one.
_Avoid_: base forme, normal form

**Forme kind**:
The reason a forme exists: default, regional, gender, mega, primal, gmax, totem, transformation or alternate. Each forme has exactly one kind.
_Avoid_: forme type

**Battle-only forme**:
A forme that exists only during a battle and reverts afterwards, such as Mega Venusaur, Aegislash (Blade) or Gigantamax Charizard.
_Avoid_: temporary forme

**Trigger**:
The item, ability, move or condition that changes one forme into another, such as Venusaurite or Stance Change.
_Avoid_: forme condition

**Appearance**:
A look of a forme that has no battle data of its own, such as Unown B, Vivillon (Polar), Koraidon (Limited Build) or Gastrodon (East Sea). It may differ from its forme in height, Pokéathlon stats or event distributions, and in nothing a battle uses. Alcremie's appearances are its nine creams. The sweet Milcery holds when it evolves is an item, not part of an appearance.
_Avoid_: cosmetic forme, cosmetic form

**Switchable appearances**:
Said of a forme whose one Pokémon can change from one of its appearances to another, such as Burmy's cloaks, Deerling's seasons or Koraidon's builds. Unown is not one: a caught Unown keeps its letter. A change from one forme to another is a trigger, not this.
_Avoid_: forms switchable, form change

**Habitat**:
The kind of place a species is filed under, such as forest, cave or rare. There are nine, and only species of the first three generations have one. It is not where a game puts the species, which is an encounter.
_Avoid_: biome, location

**Gender differences**:
Said of a species whose males and females look different, such as Pikachu's tail. It says nothing about battle data; a gender forme is a separate thing.
_Avoid_: gender forme, sexual dimorphism

**Mother**:
The female forme that a male-only forme's eggs come from, such as Nidoran♀ for Nidoran♂.
_Avoid_: breeding partner, female counterpart

**Fixed gender**:
The one gender a gender forme always has, such as female for Meowstic (F).
_Avoid_: gender forme ratio

## Availability and generations

**Availability**:
Whether an entity can be used in Scarlet and Violet, as @pkmn's Gen 9 data marks it: standard, past, future, lgpe or unobtainable. It is @pkmn's own label for one game, kept as cited. Presence in scarlet-violet must agree with it: `standard` or `unobtainable` exactly when the entity is present there.
_Avoid_: nonstandard, legality, obtainable

**Presence**:
Whether a species' forme, a move, an ability or an item is in one version group's games and can be used there, as the presence source for its kind says. Transfer-only entities count. Stored per (entity, version group) as present or absent, and a present entity may be marked unobtainable (`@pkmn`'s Unobtainable label for the group, not a pkdex claim that no route to it exists). A species is present when any of its formes is. Presence does not depend on learnsets, and a Pokédex entry is a separate relation.
_Avoid_: availability (for a version group), legality, in the dex

**Absence reason**:
How an absent entity reads in one version group, derived at read time: `future` when its `introducedIn` generation is later than the group's generation, otherwise `absent`. `absent` covers both "cut from this game" and "never added to it", because the reason compares generations, never version groups. A type past its `lastGeneration` is `absent`. An entity with no known `introducedIn`, left out or held as a missing marker, is never `future`.
_Avoid_: cut, removed, not yet released

**Presence coverage**:
Whether a source gives presence for one entity kind in one version group: `sourced`, `partial` (the source's scope covers only some entities of the kind) or `not-in-sources`. A cited table names the source and its scope. A `partial` scope may follow another kind's roster, and only `champions` and `brilliant-diamond-shining-pearl` abilities do so: they are in scope where a present or unobtainable forme carries them or the group's mod marks them, which bounds where the ability source is trusted and never makes an ability present or absent. Every entity of that kind in a `not-in-sources` group, or outside a `partial` source's scope, reads `unknown`, never absent. A cited per-entity list can also make one (entity, version group) read `unknown`.
_Avoid_: presence confidence, partial data

**Presence exception**:
An entry in `exceptions/presence-unknown.json` that sets one (entity, version group) cell to `unknown`, `present` or `absent`, overriding what the presence source gives. A `present` or `absent` entry cites a positive statement about the cell from PokeAPI, `@pkmn` or a pinned pret or PKHeX check. A missing row in a partial table is never such a statement.
_Avoid_: presence override file, absence list

**Debut group**:
The version group a forme first appeared in, from PokeAPI's form introduction column, with a DLC group counted as its base game. In a group that takes generation presence, a forme whose debut group comes later in the same generation, in release order, reads `absent`. Release order is pkdex's own list, since PokeAPI's group numbers put Emerald before FireRed and LeafGreen.
_Avoid_: introduction version, first game

**Snapshot**:
The values a record holds at its top level: those of scarlet-violet, the Gen 9 reference group, in its final patch. An entity absent from scarlet-violet holds its last `@pkmn` Gen 9 values instead. An entity no `@pkmn` data covers, which today means the Shadow moves and the Shadow type, holds its PokeAPI values. The `???` type, which `@pkmn`'s Gen 9 data lacks, holds a chart neutral to all 18 attacking types.
_Avoid_: current gen, latest data

**History field**:
A field whose value can differ by version group. Every history field is replaced as a whole value, and no field encodes a version group or a generation.
_Avoid_: per-gen field, versioned field

**Version group overlay**:
The history fields of one entity whose value in one version group differs from the snapshot, each a whole-field replacement. A value present in the group and absent from the snapshot, or the reverse, is a difference. A version group holds an overlay only for an entity that is present or `unknown` in it, never for an absent one, and scarlet-violet's overlays are empty. Overlays never chain: each one is read against the snapshot. Each field it holds is a value or a missing marker, and none equals its snapshot value.
_Avoid_: generation overlay, per-gen patch, gen mod, delta

**Settled value**:
The one value the sources give a field in one version group after precedence, with the source it came from. A game's own table wins, and a source that only fills never beats another. It becomes an overlay field only where it differs from the snapshot.
_Avoid_: resolved value, final value, merged value

**Unsourced place**:
A field in one version group where the inherited value is known not to be the game's, so only a source of the group's own can give it. With none, it holds a `no-source` marker.
_Avoid_: unknown field, gap

**Presence roster**:
The stored presence of one version group: for each entity kind its coverage allows, the IDs present, the IDs marked unobtainable and the IDs that read `unknown` (listed exceptions and entities outside a `partial` source's scope). Every other entity of that kind is absent. A kind whose coverage is `not-in-sources` has no list.
_Avoid_: game roster, dex list, availability list

**Missing marker**:
The object written where a value belongs when the value is missing and the reason matters: a code and a plain sentence, `{"missing": "<code>", "note": "..."}`. The codes are `no-source`, `did-not-exist` and `none-in-this-game`. It reads in the raw data without the library. A field that does not apply to an entity is left out, with no marker.
_Avoid_: null, sentinel, placeholder, unknown value

**No source**:
The missing marker code `no-source`: the value exists or may exist, and no allowed source supplies it. It sits on history fields and on known holes in the snapshot.
_Avoid_: unsourced list, unknown

**Did not exist**:
The missing marker code `did-not-exist`: the mechanic or thing the value belongs to did not exist in that game, such as abilities in Gen 1 or the hidden ability slot in Gen 3.
_Avoid_: null, absent (that is presence)

**None in this game**:
The missing marker code `none-in-this-game`: an optional field the snapshot has that has no value in one game, though the mechanic exists there. It is a real value of "none".
_Avoid_: unset field, cleared field, removed field

**Generation value**:
A value a source gives only per generation, such as a species' types in PokeAPI. It applies to every version group of that generation, side games and DLC groups included, unless a source gives that group its own value.
_Avoid_: default value, inherited value

**Reference group**:
The one version group of a generation whose values that generation's `@pkmn` data describes: Yellow, Crystal, FireRed-LeafGreen, HeartGold-SoulSilver, Black 2-White 2, Omega Ruby-Alpha Sapphire, Ultra Sun-Ultra Moon, Sword-Shield and Scarlet-Violet. PokeAPI's version-group rows are read as differences from it. Version groups have no order in value terms: none inherits from another.
_Avoid_: anchor group, parent group, base game

**Value granularity**:
For one history field in one version group, `version-group` when a source specific to that group has at least one row or override for the field there, else `generation`. It says how the value was sourced, not that anyone checked it.
_Avoid_: precision, confidence

**Mechanic**:
A game system that decides whether or how a history field means anything in a version group. The list is closed at eleven: abilities, hidden abilities, natures, held items, the Special stat, move category, evolution, breeding, effort yield, move accuracy and PP. Each version group records one mechanic state per mechanic.
_Avoid_: feature, gimmick (a gimmick is a battle transformation such as Mega Evolution)

**Mechanic state**:
What one version group has of one mechanic. For abilities, hidden abilities, natures and held items it is `present`, `absent` (the game has no such thing, and an allowed source shows it) or `not-in-sources` (no allowed source shows whether the game has it). Evolution, breeding, move accuracy and PP take the same three states. Effort yield is `present` or `not-in-sources`. Abilities, hidden abilities, breeding and effort yield can also be `stored`. The Special stat is `split` or `combined`, move category is `per-move` or `by-type`, and either may be `not-in-sources`.
_Avoid_: support, capability

**Stored mechanic**:
A mechanic whose values the game's own data holds but which does nothing in play, such as abilities in Legends: Z-A. Its mechanic state is `stored` and its values ship.
_Avoid_: absent, unused, hidden

**Status condition**:
A state a move or effect puts on a Pokémon in battle, such as burn, drowsy or primed, with the numbers of its rule in each version group.
_Avoid_: ailment (the entry on a move that inflicts one)

**Stat rules**:
The plain numbers a game group uses to turn base stats and training into a Pokémon's stats. The arithmetic is written in the docs and is not data.
_Avoid_: stat formula, stat calculator

**Training value**:
What a Pokémon gains to raise its stats: stat experience, effort values, awakening values, effort levels or Stat Points, depending on the game.
_Avoid_: EV (one kind of it)

**Battle rules**:
The plain numbers of a game's battle system that belong to no single record, such as stage multipliers, critical hit chances and the Z-A cooldown rule.
_Avoid_: battle engine, mechanics

**Governor**:
What decides whether a history field means anything in a version group: a mechanic, or the presence of one named entity (the move Fling for item `fling`). A governor covers a whole field, which reads `did-not-exist` where the governor is absent, or a part of it (the H slot of `abilities`), which then holds that marker if the entity has the part at all. A shape governor, such as the Special stat, changes how the value reads and never makes it missing. A governor over the values or keys of a field never makes the whole field missing. Each history field names its governors in an `@mechanic` tag.
_Avoid_: dependency, owner

**History fact**:
A hand-written assertion of one entity's resolved value in one version group, with the source row or `@pkmn` path it rests on. The facts file is the conformance suite that the build gate and the client tests both run, and no command regenerates it.
_Avoid_: golden record (a whole stored record), snapshot test

**Shadow move**:
A move of the Shadow type. XD has all 18 and Colosseum has only Shadow Rush. Its values are XD's, and what Colosseum changes sits in its history. It is not a Shadow Pokémon.
_Avoid_: Shadow Pokémon move, XD move

**Shadow Pokémon**:
A forme of Colosseum or XD that the player snags and then purifies, held on the forme as `shadowPokemon`: level, heart gauge, catch rate, the moves it has when snagged and its purification moves.

**Purification move**:
The move a Shadow Pokémon learns in place of one of its Shadow moves when purified.

**Generation**:
A numbered era of the games, 1 to 9.
_Avoid_: gen (in prose)

**Game**:
One release, such as Scarlet. A patched game has one set of values, its final patch.
_Avoid_: version

**Version group**:
The set of games that share data, such as Scarlet and Violet. It is the key of all history, and its generation is the one PokeAPI assigns.
_Avoid_: game pair

**Side game**:
A version group whose values the main data for its generation does not describe, so `@pkmn` models it, if at all, as a separate mod: Colosseum, XD, Let's Go, Brilliant Diamond-Shining Pearl, Legends: Arceus, Legends: Z-A and Champions. Mega Dimension is a DLC group of Legends: Z-A. The Japanese Gen 1 groups are not side games. The term classifies; it changes nothing about how values resolve.
_Avoid_: spin-off, non-mainline

**DLC group**:
A version group for a downloadable expansion of another group's games: The Isle of Armor, The Crown Tundra, The Teal Mask, The Indigo Disk and Mega Dimension. Its values resolve like any other version group's, and it is not a patch state of the games it expands. It has no learnsets of its own and reads those of its expanded group.
_Avoid_: expansion pass, patch

**Expanded group**:
The version group whose games a DLC group expands: Sword-Shield, Scarlet-Violet or Legends: Z-A. A DLC group names it in `expansionOf`, and a learnset or move-learner query for the DLC group reads its rows. Machines are not read through it. Reading it is not a borrowed learnset, which one forme takes from another.
_Avoid_: base game, parent group

## Related records

**Pokédex**:
A numbered list of species tied to one or more version groups, such as the Paldea Pokédex. Every PokeAPI dex ships except the Conquest gallery. The National Pokédex is one of them, and its numbers equal each species' `num`.
_Avoid_: dex (as a record name), regional variant dex

**Pokédex entry**:
One species and its number in one Pokédex. An entry names a species, never a forme, because the source numbers species. Numbers are unique within a Pokédex, and they may start at 0.
_Avoid_: dex number (for the record), regional forme entry

**Pokédex coverage**:
Whether the dataset holds a Pokédex for one version group: `present`, `no-dex` (the game has no Pokédex) or `not-in-sources` (it has one, PokeAPI lacks it). `present` is derived; the other two come from a cited table.
_Avoid_: dex support

**Evolution chain**:
The species that evolve into one another, such as Pichu, Pikachu and Raichu. Its individual evolutions may name formes.
_Avoid_: evolution family, evolution line

**Evolution**:
One link in an evolution chain from one forme to another, such as Goomy to Hisuian Sliggoo. Either end may also name an appearance, such as Shellos (East Sea) to Gastrodon (East Sea).
_Avoid_: evolution link, evolution detail, edge

**Evolution method**:
One way an evolution can happen: an evolution event plus every evolution condition that must hold, such as levelling up at night with high friendship. An evolution has one or more methods, and any one of them is enough. `isDefault` marks PokeAPI's default method for the evolution and names no game.
_Avoid_: evolution detail, evolution requirement

**Recorded in**:
The version groups a source row names for an evolution method: the game where the method was recorded, usually the one that introduced it, not every game where it works. A method not recorded in a group is one no source speaks about there.
_Avoid_: valid in, available in

**Absent in**:
The version groups where a source says an evolution does not exist: today the Let's Go, BDSP and Legends: Arceus mods, which drop edges the other games have. It is stored on the evolution as `absentIn`. It says nothing about groups no source speaks about.
_Avoid_: unavailable in, removed in

**Evolution status**:
Whether one evolution holds in one version group: `present`, `absent` or `unknown`. It is derived, never stored, in this order: the group's evolution mechanic (`not-in-sources` makes it `unknown`, `absent` makes it `absent`), then forme presence at either end (an absent end makes it `absent`, else an unknown end makes it `unknown`), then `absentIn`. Each method of the evolution is also marked `recorded` or not in that group. `src/evolutionStatus.ts` holds the derivation.
_Avoid_: evolution availability

**Evolution event**:
The action that sets off an evolution method, such as levelling up, using an item, trading or spinning around. It uses PokeAPI's vocabulary.
_Avoid_: trigger (a trigger changes a forme, not a species)

**Evolution condition**:
One state that must hold for an evolution method, such as time of day, a held item or a species in the party.
_Avoid_: requirement, criterion

**Default appearance**:
The base look of a forme that has appearances, such as Burmy (Plant Cloak) or Shellos (West Sea). Only formes with other appearances name it.
_Avoid_: base appearance, normal look

**Learnset**:
The moves one forme can learn in one version group and how, such as Alolan Raichu's moves in Scarlet and Violet. It says what the sources state, and is not a judgement on whether a Pokémon is legal. A forme either owns its learnset in a version group or borrows one.
_Avoid_: movepool, move list

**Learn record**:
One way one forme learns one move in one version group: a learn method, plus a level, an order, a machine or an enhancement level where they apply. It never stores a generation; that comes from the version group.
_Avoid_: learnset entry, move source

**Learn method**:
How a learn record teaches the move, using PokeAPI's method names, such as level-up, machine, egg, tutor, reminder or train. Dream World, Pokéwalker and Alpha are pkdex's own names, because PokeAPI has none for them. The `@pkmn/mods` Champions mod's `9M` rows ship as `train`, the method PokeAPI gives that game's own rows. TM, HM and TR are not methods; they are kinds of machine.
_Avoid_: move source, learn type

**Dream World move**:
A move a forme arrives with when it is caught in the Dream World, the Gen 5 website, such as Moonlight on Lunatone. `@pkmn` records it for the generation only, so it is a learn record in both Gen 5 version groups.
_Avoid_: hidden ability move, 5D move

**Pokéwalker move**:
A move a forme arrives with when it is caught on the Pokéwalker, the step counter sold with HeartGold and SoulSilver, such as Fly on Pikachu.
_Avoid_: walker move

**Alpha move**:
The one move a forme always knows when it is caught as an alpha in Legends: Z-A. The forme can also learn it another way there.
_Avoid_: signature move, bonus move

**Transfer mark**:
`@pkmn`'s note that a move can come from an older game through the Virtual Console or Let's Go. It is not a learn record and does not ship, because the forme's older learnsets already hold the moves.
_Avoid_: transfer move, transfer method

**Machine**:
The TM, HM or TR item that teaches a move in one version group, such as TM 007 in Scarlet and Violet.
_Avoid_: TM (as the general term)

**Borrowed learnset**:
A learnset that a forme takes from other formes in a version group, because it has no records of its own there. It is the union of the listed formes' learnsets, and the list almost always has one forme. A battle-only forme borrows from the formes it reverts to (Necrozma-Ultra from both Dusk Mane and Dawn Wings), and a forme that changes outside battle (Arceus types, Deoxys formes) borrows from the forme it changes from. Nothing ever falls back to the default forme by itself.
_Avoid_: inherited learnset, fallback learnset

**Prevo egg move**:
A move a forme can know from hatching because an earlier stage in its evolution chain learns it by breeding in the same version group, such as Fake Out on Pikachu in Scarlet and Violet, which Pichu learns by breeding there and Pikachu does not. It is a view over the earlier stage's learnset, never a learn record of the evolved forme.
_Avoid_: inherited egg move, evolution egg move

**Event distribution**:
One fixed way to get a forme that `@pkmn` lists with its level and moves, or that PKHeX, Bulbapedia or Serebii adds where `@pkmn` lacks it. It is an official giveaway, such as a Gen 9 event Charizard that knows Belly Drum, or a set Pokémon inside a game, such as the level 70 Articuno in Brilliant Diamond and Shining Pearl. It names its generation, and its version group where `@pkmn` gives one. It sits beside the learnset instead of inside it, because @pkmn records most events by generation and not by version group.
_Avoid_: event learn record, gift

**Event-only forme**:
A forme that `@pkmn` accepts only as one of its event distributions, such as Mewtwo. It is the simulator's label. It does not mean that only a giveaway can give the forme.
_Avoid_: giveaway-only, unobtainable

**Simulator encounter**:
A wild catch in `@pkmn`'s own short list, by generation and level, that the simulator accepts for a forme. It names no place and is never read as an encounter.
_Avoid_: encounter, wild level

## Locations

**Location**:
A named place in the Pokémon world, such as Viridian Forest or Mt. Coronet. Every place PokeAPI knows is a location, whether or not any encounter data exists for it. pkdex adds ten places that PokeAPI lacks: the Great Crater of Paldea, Zero Gate, Research Stations 1 to 4, Blueberry Academy and Colonnade Hollow in Paldea, and Crevasse Passage and Secret Hollow in Hisui.
_Avoid_: map, route (a route is one kind of location)

**Location area**:
A part of a location that has its own encounter table, such as one floor of a cave. A location has one or more areas.
_Avoid_: sub-location, zone

**Encounter**:
One way to meet one forme in one location area in one game: a method, a set of conditions, a level range and a rate.
_Avoid_: spawn, slot (a PokeAPI slot is raw input; several slots can sum into one encounter)

**Encounter method**:
How the player meets the pokemon, such as walking in tall grass, surfing or using a Super Rod. Uses PokeAPI's vocabulary.

**Encounter condition**:
A game state that must hold for an encounter, such as time of day, season, a swarm or a radio station.

**Encounter coverage**:
How much encounter data the dataset holds for one game: `none`, `partial` or `present`. It is what separates "no data for this game" from "not found here".
_Avoid_: completeness, support

**Special encounter**:
One Pokémon a game gives, trades or places once, such as a starter, a fossil, an in-game trade or a Titan, with whatever the game fixes about it: level, nature, IVs, moves or ball.
_Avoid_: static (one kind of special encounter), gift (another kind), event distribution

**Wild place**:
A forme at one place of a game, for a spawn that cannot be an encounter: the game gives no percent rate, or the place has no location area. It can hold levels, times, weather, a spawn weight, and a rate where only the area is missing.
_Avoid_: encounter (which has both a rate and a location area)

**Wild zone**:
A forme on one named list of a game that is not a place of its map or has no location area: a wild zone of Legends: Z-A, a mass outbreak area of Legends: Arceus, a Grand Underground cave or a Pokéwalker course.
_Avoid_: wild place (which has a location)

**Pokéwalker course**:
One of the 27 routes a Pokéwalker can walk, each with six Pokémon. Most open after a number of Watts.
_Avoid_: route

**Rare share**:
The percent of a Grand Underground cave's rare spawns that is one forme. It is not the chance of meeting that forme.
_Avoid_: rate

**Spawn weight**:
How strongly a game favors one spawn over the others at the same place and time. It is not a percentage.
_Avoid_: rate, chance

**Raid**:
One Pokémon a group battle can offer in one game, with its star rank. An event raid is offered for a limited time.
_Avoid_: den (the place a raid is found)

**Event outbreak**:
A mass outbreak that was sent out for a limited time.
_Avoid_: swarm, mass outbreak (alone)

**Trainer battle**:
One fight against a trainer in one or more games: who is fought, where, and each team they can bring. A team may depend on the player's starter, the difficulty or the rematch number.
_Avoid_: trainer record, opponent, trainer encounter

**Trainer class**:
The kind of trainer the game names before the person's name, such as Youngster or Gym Leader.
_Avoid_: trainer type, warrior rank

**Partner trainer**:
A trainer who fights beside the player in a battle of two people a side.
_Avoid_: partner (alone, which could be a Pokémon), ally

**Rematch**:
A repeat fight with the same trainer at the same place, often with another team. A rival's next fight in the story is a new trainer battle, not a rematch.
_Avoid_: second battle

**Battle facility**:
A place or tournament made for repeated battles under its own rules, such as the Battle Frontier or the Pokémon World Tournament. Some use fixed teams, which are trainer battles, and some draw from a facility pool.
_Avoid_: battle tower (one facility)

**Facility set**:
One Pokémon a battle facility can field, with the item, moves and training the game gives it.
_Avoid_: factory set (Showdown's), random-battle set, moveset

**Facility pool**:
The facility sets, or whole teams, that a trainer or stage of a battle facility draws from, or that a player may rent. A list that belongs to one known opponent, such as a World Tournament leader's, is part of a trainer battle instead.
_Avoid_: generator pool, pool (alone), roster

**Rental team**:
A ready-made team a battle facility lends the player, such as the Battle Tower's Rain Team in Sword and Shield.
_Avoid_: rental set (one Pokémon), facility pool

**Edition**:
The Japanese or the international print of one game, where the two hold different data, such as Emerald's Trainer Hill, or had different e-Reader cards or downloads released for them.
_Avoid_: release (a published pkdex package), version, language

**Coverage gap**:
A known hole in the upstream encounter data, with the PokeAPI issue that tracks it. A gap belongs to one game or to the whole dataset.

## Items

**Item**:
One thing a player can carry, hold or use, such as Potion, Light Ball, TM 007 or Peat Block. Every PokeAPI item row and every @pkmn item is one. Where both sources have the item, one record takes each field from the source the field names.
_Avoid_: held item (as the record), bag item

**Item category**:
PokeAPI's classification of an item, such as `mega-stones`, `evolution` or `all-machines`. It is a closed set taken from the snapshot.
_Avoid_: item type, item kind, item tag

**Pocket**:
The bag pocket an item category belongs to, such as `medicine` or `key`. It is a copy derived from the category.
_Avoid_: bag, pouch

**Item attribute**:
PokeAPI's raw usage label on an item, such as `holdable`, `consumable` or `usable-in-battle`. An item has none or several. Items carry no tags, so category, pocket and attributes are how items are filtered.
_Avoid_: item tag, item flag

**Shop**:
One seller in a game and what it sells: each item with its price, its currency and what unlocks it.
_Avoid_: mart, store

**Item pickup**:
An item lying on the ground or hidden at a location in one game.
_Avoid_: ground item, drop

**Wild held item**:
An item a forme holds when the player gets it in one game, with the percent chance that it holds it. In most games that means caught in the wild. In Colosseum and XD the source does not say how the player gets the Pokémon. It is kept per game, because the two games of a version group can differ.
_Avoid_: held item (alone), drop, item drop

**Berry growth**:
How a planted Berry behaves in one set of games: total hours from planting to ripe, how many Berries it yields, and what care adds. Games without planting have none.
_Avoid_: growth stage time, harvest

**Berry taste**:
The strength of a Berry's flavors in one set of games, and its smoothness where the games make Pokéblocks or Poffins.
_Avoid_: flavor text

**Donut values**:
What one Berry adds to a donut in Mega Dimension: five flavors (with fresh in place of dry), a level boost and calories.
_Avoid_: berry taste

**Cooking data**:
What one food the player makes needs and does: its recipes, ingredient values, rules and effects, for the games that have it. Mixing results that follow from these are not part of it.
_Avoid_: recipe data, eatery

**Eatery**:
A café, restaurant or food stand whose food or drink is used up on the spot, such as a Paldea restaurant or the Juice Shoppe, or that gives a prize for a battle fought there, such as Galar's Battle Café. Food it sells never enters the bag, so that food is not an item and an eatery is not a shop. A prize is an item.
_Avoid_: shop, restaurant (for all of them)

**Dish**:
One food a Paldea eatery sells or the Battle Buffet sets out. Only Paldea dishes give Meal Powers, as a sandwich does.
_Avoid_: item, recipe, meal

**Meal Power**:
A timed bonus a sandwich or a dish gives in Scarlet and Violet, with a level from 1 to 3 and usually a type. Some dishes give it for all types.
_Avoid_: Flavor Power, food buff

**Flavor Power**:
A bonus a donut gives in Mega Dimension, with a level from 1 to 3.
_Avoid_: Meal Power, donut effect

**Canari Plush**:
A key item in Legends: Z-A with a lasting effect. It comes in five colours and three levels, and each level is an item of its own.
_Avoid_: charm

**Hyper berry**:
One of the 33 Berries found only in Hyperspace Lumiose, such as Hyper Cheri Berry. It is an item of its own, not a variant of the Cheri Berry.
_Avoid_: Hyperspace form

**e-Reader berry**:
One of 12 sets of values, such as Pumkin Berry, that a card gives to the one Enigma Berry item in Ruby and Sapphire. It is not an item.
_Avoid_: Enigma Berry (as its name)

**Farm harvest**:
One crop the player pays for at the Jubilife Village farm in Legends: Arceus. It ripens after a number of caught Pokémon, not after hours.
_Avoid_: berry growth, item pickup

**Held item coverage**:
Whether the dataset holds wild held items for one game: `present` (the source has rows for it), `absent` (the game's version group has no held items) or `not-in-sources` (the game has held items, and no allowed source lists them). It is what separates "this forme holds nothing here" from "no data for this game".
_Avoid_: held item support, held item completeness

**Flavor**:
One of five tastes a berry can have: spicy, dry, sweet, bitter or sour. A berry has a strength in each, and a nature that raises one stat and lowers another likes one flavor and dislikes one. Neutral natures have no preference.
_Avoid_: taste, flavor text

**Berry data**:
Everything the games say about a Berry as a plant and an ingredient: its size and firmness, which name no game, and its berry growth, berry taste, curry rarity and donut values, which name the games they belong to.
_Avoid_: berry stats

## Contests and side modes

**Contest**:
The Pokémon Contests of Ruby, Sapphire and Emerald, and nothing later. Each move has a contest type and an appeal effect there.
_Avoid_: contest (for all four systems)

**Super Contest**:
The contests of Diamond, Pearl and Platinum, with their own appeal effects. HeartGold and SoulSilver have none.
_Avoid_: Contest

**Contest Spectacular**:
The contests of Omega Ruby and Alpha Sapphire. Moves have a contest type and an effect of their own there, and 98 moves have another type than in earlier contests.
_Avoid_: Contest, ORAS contest

**Super Contest Show**:
The contests of Brilliant Diamond and Shining Pearl. A move has an effect and a base hype there, and no contest type.
_Avoid_: Super Contest

**Hype**:
The points a move earns in a Super Contest Show. Groove, a level from -2 to 2 that the player's timing moves, can add to them.
_Avoid_: appeal (the earlier contests' points)

**Contest type**:
The one of five appeals a move has in a Pokémon Contest: cool, beauty, cute, smart or tough. It is not the move's battle type.
_Avoid_: contest category, condition

**Contest effect**:
What a move does in the contests of Ruby, Sapphire and Emerald: the hearts it earns (appeal), the hearts it takes from rivals (jam) and a line of game text.
_Avoid_: move effect

**Super contest effect**:
What a move does in the Super Contests of Diamond, Pearl and Platinum: the hearts it earns and a line of game text. It is separate from the contest effect, and many moves have both.
_Avoid_: contest effect

**Contest combo**:
An ordered pair of moves that earns more when the second follows the first in a contest. Contests, Super Contests and Contest Spectaculars have separate lists. Super Contest Shows have none here.
_Avoid_: combination, chain

**Pokéathlon stats**:
A Pokémon's lowest, usual and highest rating in speed, power, skill, stamina and jump in the Pokéathlon of HeartGold and SoulSilver. They are not base stats.
_Avoid_: performance stats, base stats

**Side feature**:
A part of a game outside battles and the main story that has its own rules, such as Poké Pelago, Pokémon Refresh or Pokémon-Amie.
_Avoid_: minigame, side game (a whole game)

**Pelago visitor**:
A wild Pokémon that may come to Isle Abeens and can be taken home. It is an encounter, because it has a place, levels and a rate.
_Avoid_: special encounter (which happens once)

**Affection**:
How much a Pokémon enjoys the player's care in Generations 6 and 7, from 0 to 255 points, shown as levels 0 to 5. It is counted apart from friendship.
_Avoid_: friendship, happiness

**Petting effect**:
What touching a Pokémon does to the player's hand in Pokémon-Amie and Pokémon Refresh, such as burning or slimy. Some effects stop the petting.
_Avoid_: status condition

**Décor item**:
A wallpaper, cushion or object that decorates the player's space in Pokémon-Amie. It never enters the bag.
_Avoid_: item, decoration (the Secret Base kind)

**Battle style preference**:
How likely a nature makes a Pokémon choose an attack, defense or support move in Emerald's Battle Palace, in percent, above and below half its HP.
_Avoid_: AI behavior

## Pokémon Conquest

**Conquest data**:
Everything pkdex holds from Pokémon Conquest, the strategy game set in Ransei. It has rules of its own, so its stats, moves and evolutions are kept apart from every other record and are never a snapshot, a history value or a version group.
_Avoid_: side game (a side game is a version group)

**Warrior**:
A person in Conquest who fights with a Pokémon, such as Nobunaga. A warrior has one to three warrior ranks.
_Avoid_: trainer

**Warrior rank**:
One stage of a warrior, with its own skill, stats and link limits. A warrior moves up a rank by a transformation, which has its own conditions.
_Avoid_: level, warrior forme

**Link limit**:
The highest link, in percent, that one warrior rank can reach with one species. Zero is a real value.
_Avoid_: max link, friendship

## Competitive and special data

**Competitive data**:
Showdown's tiers, formats, ability ratings and random-battle data. It is dated opinion and rules of play, not a fact of a game, so no record holds it.
_Avoid_: meta, legality data

**Tier**:
The rank Showdown gives a forme for one ruleset, such as `OU` or `(OU)`, which are two different tiers. A forme may have one for singles, one for doubles and one for National Dex. A source's trust tier and a drop tier are other things.
_Avoid_: rank, usage

**Ruleset**:
The generation or game a set of tiers or a format is for, such as Generation 9 or Brilliant Diamond and Shining Pearl. Where it is not a whole generation it has Showdown's own name.
_Avoid_: mod, metagame

**Format**:
One way to play on Showdown, such as [Gen 9] OU, with its rules, bans and unbans as lists. The lists alone never tell whether a team is legal.
_Avoid_: mode, tier

**Ability rating**:
Showdown's score from -1 to 5 for how useful an ability is in one generation.
_Avoid_: ability tier, strength

**Random-battle set**:
One role's candidates for a forme: the moves, abilities and types Showdown's team generator picks from. It is not a playable set.
_Avoid_: moveset, build

**Factory set**:
A whole set for a forme, with item, ability, nature, EVs and moves, where some values are lists of alternatives.
_Avoid_: random-battle set

**Generator pool**:
The formes a Showdown generator draws a team from, such as every forme of one Battle Factory tier. A move pool is the moves one set draws from.
_Avoid_: pool (alone), facility pool, roster, tier (for the group of sets)

**Draft matchup**:
Two fixed teams of six made to face each other in Showdown's Draft Factory.
_Avoid_: draft, trainer battle

**Tera Captain**:
A Pokémon in a draft matchup that its team lets Terastallize. A team has up to two.
_Avoid_: Tera user

**CAP entry**:
A Pokémon, move, ability or item made by Smogon's Create-A-Pokémon project. It is fan-made, is in no game, and is reached only through the CAP lookup.
_Avoid_: fakemon, custom entry

**Special entry**:
An official oddity that is not a normal Pokémon: a Pokéstar Studios prop of Black 2 and White 2, or the glitch MissingNo. It is never fan-made.
_Avoid_: custom entry, extra

**Simulator tag**:
Showdown's label for why something is past: `true-past` for what never left its first games, `past-unobtainable` for what no player could get.
_Avoid_: species tag, availability

**Field effect**:
What a move puts on one side, one slot or the whole field, such as Reflect, Wish or Trick Room. Weather is separate.
_Avoid_: side condition, pseudo-weather

**Restricted legendary, sub-legendary**:
Showdown's split of the legendary species, such as Mewtwo and Articuno. Both also carry the tag `legendary`.
_Avoid_: box legendary, minor legendary

## Sprites

**Sprite**:
One image file that exists for one forme, appearance or item in one sprite set and sprite variant, such as the shiny back image of Unown B in Black and White. A sprite is recorded only when the file is known to exist. A missing sprite is absent, never filled with another image.
_Avoid_: sprite URL (as stored data), fallback sprite, sprite ref

**Sprite set**:
One family of sprite files drawn in one style or for one game, such as HOME renders, official artwork, Scarlet and Violet icons or Gold's animated sprites. A game sprite set belongs to one version group or one version.
_Avoid_: sprite source, sprite style

**Sprite variant**:
Which image within a sprite set: front or back, shiny or not, female or not. The female flag marks only a female-difference image. A gender forme such as Meowstic (F) is its own forme and uses the non-female variants.
_Avoid_: sprite type, sprite kind

**Sprite gap**:
A forme, appearance or item that has no sprite at all, recorded with a reason.
_Avoid_: missing sprite, placeholder sprite

**Sprite commit**:
The one commit of the PokeAPI sprites repository that a release's sprites are checked against and point at.
_Avoid_: sprite version, sprite snapshot

## Identity

**ID**:
The one string that names a record within its entity type, such as `swords-dance`, `giratina-origin` or `human-like`. It is derived from the @pkmn display name when @pkmn has the entity, and is the PokeAPI name otherwise. Each entity type has its own namespace, so a species and its default forme share an ID.
_Avoid_: slug, key, Showdown id (for pkdex's own IDs)

**Source ID**:
The name a source uses for the same record, such as the Showdown id `swordsdance` or the PokeAPI name `giratina-altered`. Records ship them for lookup, but references never use them.
_Avoid_: alias, alternate ID

**Crosswalk**:
The checked-in table that says what each PokeAPI row means when its name isn't an exact ID match: map it to an ID, map it to an appearance, merge it with others, split it, or drop it with a reason.
It also holds the few Showdown names that match no ID, each for the one file it appears in.
A default form row with no match and no entry follows its `pokemon` row instead.
_Avoid_: slug map, override table

**Default form row**:
The one `pokemon-form` row PokeAPI marks `is_default` for a PokeAPI `pokemon`. With no exact match and no crosswalk entry, it resolves the way its `pokemon` row does, linked by `pokemon_id`.
_Avoid_: base form, default form (alone)

## Build

**Source**:
One upstream the build reads, recorded under one key of the source manifest with its own trust tier. One repository read for two purposes, such as PKHeX's personal tables and its wild files, is two sources.
_Avoid_: provider, upstream (for the key)

**Source adapter**:
What one fetched source says about itself: how to fetch its value, what makes that value sound, and what the source manifest records of it. PokeAPI is a source without one, because it answers many queries instead of giving one value.
_Avoid_: loader, reader, plugin

**Source cache**:
The gitignored store of raw source responses that the fetch stage writes and every later stage reads. Transform never touches the network.
_Avoid_: raw data, data cache

**Source manifest**:
The committed record of which source state a build used: @pkmn package versions, the PokeAPI fetch date, and each query's row count and content hash.
_Avoid_: lockfile, metadata

**Build manifest**:
The committed record beside the output of each entity's record count and each output file's hash. The shrink check compares against it.
_Avoid_: counts file, index

**Build report**:
The per-run, never-committed JSON and Markdown summary of `report` findings, errors, stale exceptions and count deltas.
_Avoid_: build log

**Severity**:
How a validation finding acts: `error` blocks the whole write, `report` goes into the build report and never blocks. There is no third level.
_Avoid_: warning, soft fail

**Exceptions file**:
A committed file of entries that excuse one check, each with a key, a reason and the date added. Allowlists and the shrink acceptance file use the same format.
_Avoid_: ignore list, override

**Manual fill file**:
A committed file of values the user fills in by hand where the data holds a missing marker. Each entry holds the key of the missing value, the value, where it came from and the date, and a filled value replaces the marker. It excuses no check, and the build ships it empty.
_Avoid_: override file, patch file, exceptions file

**History conflict**:
A historical value on which two sources disagree, such as PokeAPI and @pkmn at a reference group, or a mod and a PokeAPI difference. The build fails on it until an exceptions file entry names the winning source and its evidence. The data ships one value.
_Avoid_: source mismatch, discrepancy

**Simulator device**:
A value @pkmn holds because the battle simulator needs it, not because a game has it, such as the `???` type or `accuracy: true`. It is not a history conflict. A closed table says what ships in its place.
_Avoid_: sim artifact, quirk

**Golden fixture**:
A committed canonical record whose built values must match exactly, checked both by the build gate and by the tests.
_Avoid_: snapshot test, sample

**Source fixtures**:
A small committed set of real source responses, trimmed to a few records, that transform unit tests and the determinism test run from offline.
_Avoid_: mock data, test data

## Distribution

**Data tree**:
The `data/` folder one build writes: one file per entity, `index.json` per type, indexes, `meta.json`, `manifest.json` and the NOTICE. npm, the jsDelivr CDN and the release zip all carry the same bytes.
_Avoid_: dump, bundle, data folder (for the shipped artifact)

**Data version**:
The version of one published data tree, stated in `meta.json`. It always equals the package version of the release that carried it. Positional references such as an event index are valid only within one data version.
_Avoid_: snapshot (as a version name), build number

**Borrowed copy**:
A borrowed learnset written into the borrowing forme's learnset file and marked with `borrowedFrom`, so one fetch answers a lookup. The forme record keeps the `learnsetFrom` pointer, which is the source of truth. In `champions` alone, a forme the mod lists with no rows of its own also borrows its species' learnset, as Showdown does.
_Avoid_: inherited copy, duplicate learnset

**Precomputed index**:
A generated reverse lookup in `data/indexes/`, such as move-learners or forme-encounters. It is never edited by hand and is rebuilt from the entity files in the same build.
_Avoid_: cache, lookup table

## Client

**Client**:
The runtime object `createDex` returns. It reads one data tree through one data source, caches what it reads, and answers lookups asynchronously.
_Avoid_: Dex class, SDK, API (for the object itself)

**Data source**:
Where a client reads the data tree from: the installed package's `data/` in Node, the version-pinned jsDelivr tree elsewhere, or a caller's base URL or reader.
_Avoid_: backend, provider, loader (for the location)

**Index summary**:
One entry in a type's `index.json`: the ID, the display name, the source IDs and the fields a client can filter that type by. A field is filterable exactly when it is in the summary.
_Avoid_: stub, preview record

## Release

**Release**:
One published package version: the npm tarball, the jsDelivr URLs pinned to it, the GitHub Release with the data zip, and the annotated `v` tag on the release commit. A release is never unpublished; a bad one is deprecated and fixed forward.
_Avoid_: build, deploy, snapshot

**Schema version**:
An integer in `meta.json` that goes up on every breaking change to the data tree's paths, file shapes or field meanings. Additive changes leave it alone.
_Avoid_: format version, API version

**Breaking change**:
A change that can make a consumer's working code or stored reference fail: a removed or moved path, a removed or retyped field, a field that became optional, a changed field meaning, a removed or renamed ID with no renames-table entry, or a removed or changed client export. In 0.x it bumps the minor version.
_Avoid_: major change, incompatible data

**Baseline release**:
The release a new build is compared against: the highest `v` tag whose commit holds a build manifest, unless a run names another. Its committed manifests, ID lists, schema fingerprint and API report are the "before" side of every diff.
_Avoid_: previous build, last run

**Change report**:
The generated summary of what one release changed against its baseline release: source versions, record counts, IDs added and removed, and changed files per type. It feeds the changelog's Data part and ships as `changes.json` on the GitHub Release.
_Avoid_: diff, release notes (for the generated part)

**Schema fingerprint**:
A committed listing of the data tree's path patterns and each entity type's fields with their JSON type and optionality. A breaking difference from the baseline's fingerprint without a schema version bump fails the release.
_Avoid_: schema hash, JSON Schema (unless the field inventory ships one)

**Renames table**:
A hand-curated, cumulative list of old ID to new ID per type, added before 1.0. A rename listed there is not a breaking change.
_Avoid_: alias table, redirects

## Text and notices

**Game text**:
Verbatim descriptive passages from the games: Pokédex entries and the in-game description sentences for species, moves, abilities and items (PokeAPI's `flavor_text_entries` for any entity). Labels are not game text, even when the games show them. pkdex ships it in the `flavorText` field: one entry per game on species (ADR 0007), and one row per different text, with the version groups that use it, on moves, abilities and items (ADR 0008).
_Avoid_: flavor text (for anything but the `flavorText` field), description

**Upstream prose**:
Descriptive text an upstream project wrote and licenses, such as @pkmn `desc`/`shortDesc` (MIT) or PokeAPI effect entries (BSD-3). pkdex ships it as the upstream ships it in `effect` and `shortEffect`, which are summaries and not game text, though some strings copy the games' wording.
_Avoid_: flavor text, official text

**Label**:
A short identifier-like phrase: an entity name, a species category ("Seed Pokémon") or a location name. Labels ship under the trademark notice. They are not prose.
_Avoid_: title, caption

**Text redaction**:
One entry in the checked-in text redaction list (entity type, ID, field, reason, date) that removes one upstream prose field or one record's whole `flavorText` from the build. An entry is added only when a rights holder names the text; matching the games' wording is no reason. The field is then absent, and the validator accepts the absence only because the list names it. A stale entry fails the build.
_Avoid_: censor list, blocklist

**Notice files**:
`LICENSE` (MIT, code), `NOTICE` (credits, ownership and trademark lines) and `LICENSE-DATA` (MIT for pkdex's own data work plus the full upstream license texts), committed at the repo root. The write stage copies `NOTICE` and `LICENSE-DATA` into `data/`, and the build fails if a copy differs.
_Avoid_: legal files, attribution file

## Docs

**Schema reference**:
The per-type field pages in `docs/schema/`, generated from the TSDoc on the record types. Each field row gives its JSON type, whether it is required, its source and a summary. It is never edited by hand.
_Avoid_: field registry, data dictionary

**Source tag**:
The `@source` TSDoc tag on a record field: `pkmn`, `pokeapi` (optionally with a `>` fallback), `derived` with its rule in the summary, or `curated:<path>`. An optional `@crosscheck` names a report-only cross-check. It is the field-level provenance.
_Avoid_: provenance flag, origin

**Generated region**:
A block of a hand-written doc between marker comments that a generator rewrites, such as the coverage table in the README or the gap tables in `docs/limitations.md`. Data-derived regions are rewritten only by the release build.
_Avoid_: auto section, template block
