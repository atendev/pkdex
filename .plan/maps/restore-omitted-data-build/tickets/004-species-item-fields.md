---
type: task
blocked_by: [003-descriptions]
assets: []
---

# Add the new species, forme, item and nature facts

## Question

Habitat, gender differences, the forme flags, simulator encounters, Pokéathlon stats, event fields, new appearances, item boosts and `ignoresKlutz`, the filled fling power, nature fields, and Berserk Gene. Contests, berries and Conquest are tickets 005 and 006.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md), [Items the positive-number filter drops](../../restore-omitted-data/tickets/021-dropped-items-filter.md). Read their Answers. Do not reopen them.

## Tests

- `genderDifferences` on 102 species; `eventOnly` on 202 formes; `habitat` filters `species.list`.
- 1,467 `@pkmn` events ship.
- The forme pictures of Xerneas show Active.
- Berserk Gene is an item; the CAP items stay out.
- An empty appearance `baseForme` still fails the build.

## Done when

- [ ] Each field in ticket 009's tables, apart from berry and contest, ships with schema page and golden records.
- [ ] Tests above, type check and `bun run docs:check` pass

Last child thread: thread:delegated-task:command%3Amcp%3Ad2a5f08b-8d9e-4a28-b58b-241d73b8d3b7%3Adelegate-task%3Adb59cc4c-a849-44ee-b456-be00e9635ef5 | branch t3/species-forme-item-nature-facts-4
