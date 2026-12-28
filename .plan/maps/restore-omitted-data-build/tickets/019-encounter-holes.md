---
type: task
blocked_by: [017-one-time-pokemon, 018-wild-places]
assets: []
---

# Fill encounter holes in older games

## Question

Omega Ruby, Alpha Sapphire, shaking grass and the other PokeAPI holes from Bulbapedia, checked by PKHeX's wild files; Solaceon Ruins rows, the Backlot and the Brilliant Diamond and Shining Pearl forms.

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- PokeAPI's row stays where it has one, and every difference is reported.
- Solaceon Ruins gives 28 rows with `spot` and `rate`.

## Done when

- [ ] Coverage tables show the new state of each game.
- [ ] Tests above, type check and `bun run docs:check` pass
