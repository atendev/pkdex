---
type: task
blocked_by: [017-one-time-pokemon]
assets: []
---

# Ship Paldea, Hisui and Z-A spawns and the Pokéwalker

## Question

Wider `WildPlace` and `WildZone` rows, the seven new locations, the Pokéwalker courses and the Grand Underground level table (`dex.locations.undergroundLevels`).

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- The build fails if PokeAPI adds one of the seven places.
- Existing Serebii rows keep their values.
- Pokéwalker rows carry unlock Watts and moves.

## Done when

- [ ] Every spawn family in ticket 012 ships, with page coverage reported per game.
- [ ] Tests above, type check and `bun run docs:check` pass
