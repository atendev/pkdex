---
type: task
blocked_by: [004-species-item-fields]
assets: [../assets/036-appearances-pokeathlon-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T10:34:00Z
---

# Add the new appearances and Pokéathlon stats

## Question

The two parts of [ticket 004](./004-species-item-fields.md) that were not written. Its `## Handoff` section has the appearance design and the Pokéathlon source.

Implements: [Which species and item facts get fields](../../restore-omitted-data/tickets/009-species-item-fields.md). Read its Answer. Do not reopen it.

## Tests

- The forme pictures of Xerneas show Active.
- An empty appearance `baseForme` still fails the build.

## Done when

- [x] The appearances and Pokéathlon stats ship with schema pages and golden records.
- [x] Tests above, type check and `bun run docs:check` pass

`switchableAppearances` (its own table, ticket 009's Answer) was not written in ticket 004 either. It ships here.

## Answer

Appearances, Pokéathlon stats and `switchableAppearances` ship, with schema pages, golden records and the two ticket tests. Choices are in the [report](../assets/036-appearances-pokeathlon-report.md).

Counts from the fixture build: 522 formes with `pokeathlon` and 4 appearances with their own, 8 appearances with `height`, 7 switchable formes.

Not checked: a fresh-source build, and `fixtures:trim` (only two fixtures were refetched).
