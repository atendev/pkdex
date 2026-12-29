---
type: task
blocked_by: [003-descriptions]
assets: [../assets/004-species-item-fields-report.md]
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T10:55:33Z
---

# Add the new species, forme, item and nature facts

## Question

Finish, document and review what is already written: habitat, gender differences, the forme flags, simulator encounters, event fields, item boosts and `ignoresKlutz`, the filled fling power, nature fields, and Berserk Gene. Appearances and Pokéathlon stats are [ticket 036](./036-appearances-pokeathlon.md) (split agreed by the owner, 2026-12-29).

Draft: branch `t3/species-forme-item-nature-facts-4` at `f356a488`, with a `## Handoff` section in its copy of this ticket. Start from it and merge the build master branch into it. Contests, berries and Conquest are tickets 005 and 006.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md), [Items the positive-number filter drops](../../restore-omitted-data/tickets/021-dropped-items-filter.md). Read their Answers. Do not reopen them.

## Tests

- `genderDifferences` on 102 species; `eventOnly` on 202 formes; `habitat` filters `species.list`.
- 1,467 `@pkmn` events ship.
- Berserk Gene is an item; the CAP items stay out.

## Done when

- [x] Each written field ships with schema page and golden records.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Every field in the question ships, with schema pages, golden records and count tests. Appearances, Pokéathlon stats of formes and `switchableAppearances` are [ticket 036](./036-appearances-pokeathlon.md). Choices are in the [report](../assets/004-species-item-fields-report.md).

Counts from the fixture build: 102 species with `genderDifferences`, 386 with `habitat`, 202 `eventOnly` formes, 1,467 events, 449 simulator encounters, 13 items with `boosts`, 8 with `ignoresKlutz`, 39 species with `hiddenAbilityMaleOnly` in the two Gen 5 groups.

Not checked: a fresh-source build, and `fixtures:trim` (the source cache misses a Bulbapedia response).
