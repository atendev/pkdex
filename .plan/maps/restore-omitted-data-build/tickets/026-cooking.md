---
type: task
blocked_by: [002-loading-and-limits, 005-contests-berries, 007-missing-items]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship cooking data

## Question

`data/cooking/` and `dex.cooking`, with the pret corrections, and the shared second-source text check that later tickets reuse.

Implements: [How cooking data and the missing Z-A items ship](../../restore-omitted-data/tickets/027-cooking-data-shape.md). Read their Answers. Do not reopen them.

## Tests

- The third donut star is 350; PKHeX's donut Berry table is a build check.
- Each Serebii chance row adds to 100, give or take rounding.
- Text that fails the second source is left out and listed.

## Done when

- [x] Every food file in ticket 027 ships and its build conditions hold.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Eight food files ship in `data/cooking/`, read through `dex.cooking.get(food)`: sandwiches, curries, donuts, poffins, pokeblocks, poke-puffs, aprijuice and poke-beans. `scripts/build/lib/secondSource.ts` is the shared text check for later tickets. Decisions and the audit: [report](../assets/026-cooking-report.md).

- **Left out, no second source:** 10 sandwich and 1 curry description, all donut Flavor Power and kind texts, and the Aprijuice taste messages (decided in auto mode). The build report lists them.
- **pret's numbers ship** for the gold Pokéblock and Platinum's Poffin smoothness floor. Both are in `exceptions/history-conflicts.json`, which gained a `cooking` kind.
- **Platinum only:** the smoothness floor and the four-negatives foul rule, because `pokediamond` was not read (decided in auto mode).
- **NPC Pokéblock table:** the build works out every cell from the shipped constants. The 10 cells it cannot give ship as `npcResults`.
- **Curry experience:** Serebii gives a base number for three of the five ratings. It ships as `baseExperience`.
- **Size:** the eight files are 27.5 kB gzipped.
- **Excluded:** Hyper Berries are no items, so their donut values do not ship.

Release still needs a fresh-source build of `manifests/`.

