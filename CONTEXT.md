# pkdex

A Pokémon data library: a Gen 9 snapshot of battle data from @pkmn and game data from PokeAPI, shipped as typed data with a small client.

## Language

### Locations

**Location**:
A named place in the Pokémon world, such as Viridian Forest or Mt. Coronet. Every place PokeAPI knows is a location, whether or not any encounter data exists for it.
_Avoid_: map, route (a route is one kind of location)

**Location area**:
A part of a location that has its own encounter table, such as one floor of a cave. A location has one or more areas.
_Avoid_: sub-location, zone

**Encounter**:
One way to meet one forme in one location area in one game version: a method, a set of conditions, a level range and a rate.
_Avoid_: spawn, slot (a PokeAPI slot is raw input; several slots can sum into one encounter)

**Encounter method**:
How the player meets the pokemon, such as walking in tall grass, surfing or using a Super Rod. Uses PokeAPI's vocabulary.

**Encounter condition**:
A game state that must hold for an encounter, such as time of day, season, a swarm or a radio station.

**Encounter coverage**:
How much encounter data the dataset holds for one game version: `none`, `partial` or `present`. It is what separates "no data for this game" from "not found here".
_Avoid_: completeness, support

**Coverage gap**:
A known hole in the upstream encounter data, with the PokeAPI issue that tracks it. A gap belongs to one version or to the whole dataset.
