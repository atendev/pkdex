---
type: task
blocked_by: []
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T14:01:00Z
---

# Add descriptions and prices for the added Legends: Arceus items

## Question

The Legends: Arceus items added by [ticket 007](./007-missing-items.md) have no descriptions or prices. See [its report](../assets/007-missing-items-report.md).

Implements: [How descriptions ship](../../restore-omitted-data/tickets/008-description-records.md), [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Do not reopen them.

## Done when

- [ ] Each of those items has a description and price, or `docs/limitations.md` lists why not.
- [ ] Tests, type check and `bun run docs:check` pass
