---
type: task
blocked_by: [008-learn-methods, 017-one-time-pokemon]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship Paldea, Hisui and Z-A spawns and the Pokéwalker

## Question

Wider `WildPlace` and `WildZone` rows, the seven new locations, the Pokéwalker courses and the Grand Underground level table (`dex.locations.undergroundLevels`).

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md), [How extra learnset sources ship](../../restore-omitted-data/tickets/011-learnset-shape.md). Read their Answers. Do not reopen them.

## Tests

- The build fails if PokeAPI adds one of the seven places.
- Existing Serebii rows keep their values.
- Pokéwalker rows carry unlock Watts and moves.
- Pokéwalker slots and learn rows come from the same read, and a test checks that they agree.
- The Grand Underground has `unlock` and the rare rows' `rareShare`.

## Done when

- [ ] Every spawn family in ticket 012 ships, with page coverage reported per game.
- [ ] Tests above, type check and `bun run docs:check` pass
