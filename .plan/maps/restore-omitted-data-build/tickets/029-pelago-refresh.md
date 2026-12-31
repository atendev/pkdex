---
type: task
blocked_by: [016-stat-battle-rules, 018-wild-places, 026-cooking]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T08:31:00Z
---

# Ship Poké Pelago and Pokémon Refresh data

## Question

Four files in `data/side-features/`, `dex.pelago` and `dex.refresh`, the Isle Abeens encounter rows, affection in `battle-rules.json`.

Implements: [How Poké Pelago and Refresh data ship](../../restore-omitted-data/tickets/032-pelago-refresh-shape.md). Read their Answers. Do not reopen them.

## Tests

- 300 encounter rows with exact rates.
- Mohn's lines do not ship.
- Messages that fail the second source are left out and listed.

## Done when

- [ ] Ticket 032's files and rows ship.
- [ ] Tests above, type check and `bun run docs:check` pass
