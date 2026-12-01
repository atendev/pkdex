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
A visual-only variant of a forme with no battle data of its own, such as Unown B, Vivillon (Polar) or Gastrodon (East Sea).
_Avoid_: cosmetic forme, cosmetic form

**Fixed gender**:
The one gender a gender forme always has, such as female for Meowstic (F).
_Avoid_: gender forme ratio

## Availability and generations

**Availability**:
Whether an entity can be used in Scarlet and Violet, as @pkmn's Gen 9 data marks it: standard, past, future, lgpe or unobtainable.
_Avoid_: nonstandard, legality, obtainable

**Snapshot**:
The dataset's single reference generation (Gen 9). Each record holds its latest-known values, which for an entity absent from Gen 9 are its last values.
_Avoid_: current gen, latest data

**Generation overlay**:
A sparse set of whole-field replacements for one entity in one earlier generation, applied over the snapshot.
_Avoid_: per-gen patch, gen mod, delta

**Generation**:
A numbered era of the games, 1 to 9.
_Avoid_: gen (in prose)

**Game**:
One release, such as Scarlet.
_Avoid_: version

**Version group**:
The set of games that share data, such as Scarlet and Violet.
_Avoid_: game pair

## Related records

**Pokédex**:
A numbered list of species for one region or game, such as the Paldea Pokédex. An entry names a species and may name one forme that is not battle-only.
_Avoid_: dex (as a record name)

**Evolution chain**:
The species that evolve into one another, such as Pichu, Pikachu and Raichu. Its individual evolutions may name formes.
_Avoid_: evolution family, evolution line

**Learnset**:
The moves one forme can learn and how.
_Avoid_: movepool, move list
