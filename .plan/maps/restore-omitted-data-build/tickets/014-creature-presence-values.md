---
type: task
blocked_by: [001-za-base-experience, 007-missing-items, 013-move-battle-values]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T12:03:34Z
---

# Add presence states, old names and bag pockets

## Question

The `stored` state, the `accuracy` and `pp` mechanics, friendship of Hoopa Unbound and Galarian Stunfisk, `name` and `pocket` history, National Pokédex membership, and `@pkmn/mods` 0.11.3 for Champions abilities.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md). Read their Answers. Do not reopen them.

## Notes from earlier tickets

- The five Z-A accuracy boxes were read by [Add the missing move battle values](./013-move-battle-values.md): Recover and Shore Up hold a dash, Fire Blast 85, Air Slash 95 and Focus Blast 70. These are not a real Z-A accuracy (two dashes, three main-series numbers, and the battle page says Z-A has none), so `accuracy` is `did-not-exist` there.

## Tests

- Abilities read `stored` in Let's Go, Arceus and Z-A; held items stay `absent` in the first two.
- `Move.accuracy` in Z-A is `did-not-exist`, unless ticket 013's five boxes showed a value.
- `get` accepts an old name only when it matches one record.
- 89 Champions abilities read `absent`.

## Done when

- [ ] Ticket 013's creature table is complete.
- [ ] Tests above, type check and `bun run docs:check` pass
