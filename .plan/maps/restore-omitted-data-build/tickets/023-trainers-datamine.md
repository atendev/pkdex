---
type: task
blocked_by: [022-trainers-bulbapedia]
assets: [023-trainers-datamine-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T04:42:38Z
---

# Fill trainer teams from pret and za-textport

## Question

pret values for Generations 1 to 4 and the Z-A trainers. Measure package size after and record it.

Implements: [Trainer records](../../restore-omitted-data/tickets/019-trainer-records.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- Roxanne in Emerald has her Potions first and three Full Restores on rematch.
- A pret row that joins nothing or two things is reported and not shipped.
- `00_test_data` does not ship.
- IVs and AI flags ship only for games whose conversion is confirmed.

## Done when

- [x] Coverage per game reads `none`, `partial` or `present`, and the size is in the ticket.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

`dex.trainers` now holds pret's values for Generations 1 to 4 (used items, AI flags, IVs or DVs, held items, moves) and za-textport's Legends: Z-A teams. `Game.trainerCoverage` reads `present` for Legends: Z-A and Mega Dimension, `partial` for the other games with battles and `none` for the rest.

**Size (2026-12-31):** unpacked 108,692,755 bytes, tarball 11,156,643, 16,895 files. `data/trainers` is 9,898,068 bytes. All under the limits of ticket 014.

**Gaps** (also in `docs/limitations.md`):

- 1,176 pret rows join no Bulbapedia team or more than one, so they add nothing.
- Red, Blue and Yellow have no used items or AI flags. Diamond and Pearl have no AI flags.
- Legends: Z-A has no IVs, natures or abilities from the table. 3,394 of its rows ship without a name or place.

**Tests:** type check and `bun run docs:check` pass. With built data, 2,174 tests pass and 2 fail: the sprite URL test ([ticket 037](./037-sprite-list-cache.md)) and the pack test, which lacks `special` ([ticket 040](./040-release-test-gaps.md)). A live build differs from some golden records, because goldens follow the fixtures. `manifests/` still need a fresh-source build.
