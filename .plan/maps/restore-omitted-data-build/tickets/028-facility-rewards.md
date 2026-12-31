---
type: task
blocked_by: [022-trainers-bulbapedia, 027-eateries]
assets: [../assets/028-facility-rewards-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T08:31:00Z
---

# Ship Battle Café, Buffet and Food Court rewards

## Question

Three more files in `data/eateries/`.

Implements: [How Battle Café, Buffet and Food Court rewards ship](../../restore-omitted-data/tickets/039-cafe-buffet-rewards-shape.md). Read their Answers. Do not reopen them.

## Tests

- 23 café rewards and 21 per town, 9 dishes, 3 covers, 5 serving lines, 4 reward tiers, 3 meals.
- Each random choice has an `odds` marker that never says the odds are equal.

## Done when

- [x] All three files ship, with no trainer teams in them.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

`battle-cafe`, `battle-buffet` and `mauville-food-court` ship in `data/eateries/` through `dex.eateries`, in ticket 039's shapes and with no trainer teams. Serebii's pages confirm no buffet dish name or game line, so the nine names are markers that quote Bulbapedia and the thirteen lines are left out and listed, as ticket 039 rules. The marker gate accepts the ticket's worded notes at these places only. Serebii's two extra Café items are recorded as conflicts. `manifests/` still need a fresh-source build. Decisions and audit: [report](../assets/028-facility-rewards-report.md).
