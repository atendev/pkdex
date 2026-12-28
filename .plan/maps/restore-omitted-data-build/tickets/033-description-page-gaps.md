---
type: task
blocked_by: []
assets: []
---

# Read the description pages the parser cannot read

## Question

Widen the Bulbapedia description parser for the pages it cannot read (some Mega Stones, Leaf Letters, Dragon Cheer, Solid Rock). See [the report](../assets/003-descriptions-report.md).

Implements: [How descriptions ship](../../restore-omitted-data/tickets/008-description-records.md). Do not reopen it.

## Done when

- [ ] Those records carry `flavorText`, or `docs/limitations.md` still lists them with the reason.
- [ ] Tests, type check and `bun run docs:check` pass
