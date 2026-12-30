---
type: task
blocked_by: [017-one-time-pokemon, 018-wild-places, 026-cooking]
assets: [../assets/027-eateries-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T20:11:19Z
---

# Ship restaurant, café and stall food

## Question

Five files in `data/eateries/` and the eatery lookup, named by ticket 014's rules.

Implements: [How restaurant, café and stall food ships](../../restore-omitted-data/tickets/037-meals-stalls-shape.md). Read their Answers. Do not reopen them.

## Tests

- The build fails unless it finds 19 eateries, 87 dishes, 17 cafés, 126 café rows and 67 Juice Shoppe Berries.
- None of this food is an `Item` or `Shop` record.

## Done when

- [x] All five files ship with the text check run.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

The five files ship in `data/eateries/` through `dex.eateries.get(file)`, as ticket 037 shaped them: `paldea-meals`, `lumiose-cafes`, `lumiose-restaurants`, `juice-shoppe` and `alola-food`. The build fails on a wrong count of eateries, dishes, cafés, café rows or Juice Shoppe Berries. Nine dish descriptions are left out because Serebii words them differently. Where Serebii's Meal Powers or a café price differ, Bulbapedia's ships and the difference is recorded. Decisions and audit: [report](../assets/027-eateries-report.md) (decided in auto mode).

Excluded, as ticket 037 says: where in a town a branch stands, descriptions of the places, bean colors and wiki prose. The Battle Café, Battle Buffet and Mauville Food Court are ticket 038's.
