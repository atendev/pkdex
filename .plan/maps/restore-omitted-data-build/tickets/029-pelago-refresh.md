---
type: task
blocked_by: [016-stat-battle-rules, 018-wild-places, 026-cooking]
assets: [../assets/029-pelago-refresh-report.md]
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

- [x] Ticket 032's files and rows ship.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Ticket 032's data ships: four files in `data/side-features/`, `dex.pelago` and `dex.refresh`, 300 Isle Abeens encounter rows with exact rates, and `affection` in `battle-rules.json`. No second source quotes the affection battle lines, so all are left out and listed, and only the Isle Avue lines and three Isle Aphun path texts ship. PokeAPI already held 254 of the rows with rounded rates, not the 4 ticket 032 assumed; the owner chose the exact rates on 2026-12-31. `manifests/` still need a fresh-source build. Details: [report](../assets/029-pelago-refresh-report.md).
