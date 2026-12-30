---
type: task
blocked_by: [017-one-time-pokemon, 018-wild-places, 026-cooking]
assets: []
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

- [ ] All five files ship with the text check run.
- [ ] Tests above, type check and `bun run docs:check` pass
