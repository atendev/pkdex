# Pokédex entries ship

The species record holds the English Pokédex entries as `flavorText`, read from PokeAPI. This reverses the decision of ticket 016 of the pkdex rebuild, which dropped them.

The owner asked for them on 2026-12-27: the entries are part of what a Pokédex library is for. Ticket 016 had been decided in auto mode.

## The risk taken

The entries are the games' own text, owned by Nintendo and The Pokémon Company, and no license covers them. They are the part of the package most likely to draw a takedown notice, and an npm takedown removes whole package versions, code included. `NOTICE` says whose text it is, and the takedown route in the README applies.

## Scope

Replaced by [ADR 0008](./0008-game-text-ships-for-moves-abilities-items.md).

Species entries only. The description text of moves, abilities and items still does not ship.
