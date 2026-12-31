---
type: task
blocked_by: [023-trainers-datamine, 024-facility-pools]
assets: [../assets/025-fixed-teams-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T08:31:00Z
---

# Ship fixed facility teams and Pyramid items

## Question

Leon's rosters, rental teams and Pyramid items in the pool files; World Tournament lists and the 14 Japanese tower rows as trainer battles with `edition`.

Implements: [How fixed facility teams ship](../../restore-omitted-data/tickets/034-fixed-teams-shape.md). Read their Answers. Do not reopen them.

## Tests

- A list of one known opponent is a trainer battle; a shared list is a pool.
- The new `when` keys are in the condition table.

## Done when

- [x] Each list in ticket 034 ships once, in the shape its border rule gives.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Leon's rosters, the rental teams and the Pyramid item tables are in the pool files. World Tournament lists and the Japanese tower rows are trainer battles with `edition`, and Trainer Hill and Trainer Tower teams carry pret's numbers. Gaps are in `docs/limitations.md`. Choices and checks are in the [report](../assets/025-fixed-teams-report.md).
