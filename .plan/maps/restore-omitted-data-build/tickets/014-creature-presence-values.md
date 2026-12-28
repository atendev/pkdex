---
type: task
blocked_by: [001-za-base-experience, 007-missing-items, 013-move-battle-values]
assets: []
---

# Add presence states, old names and bag pockets

## Question

The `stored` state, the `accuracy` and `pp` mechanics, friendship of Hoopa Unbound and Galarian Stunfisk, `name` and `pocket` history, National Pokédex membership, and `@pkmn/mods` 0.11.3 for Champions abilities.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md). Read their Answers. Do not reopen them.

## Tests

- Abilities read `stored` in Let's Go, Arceus and Z-A; held items stay `absent` in the first two.
- `Move.accuracy` in Z-A is `did-not-exist`, unless ticket 013's five boxes showed a value.
- `get` accepts an old name only when it matches one record.
- 89 Champions abilities read `absent`.

## Done when

- [ ] Ticket 013's creature table is complete.
- [ ] Tests above, type check and `bun run docs:check` pass
