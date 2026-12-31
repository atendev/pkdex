---
type: task
blocked_by: [022-trainers-bulbapedia, 027-eateries]
assets: []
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

- [ ] All three files ship, with no trainer teams in them.
- [ ] Tests above, type check and `bun run docs:check` pass
