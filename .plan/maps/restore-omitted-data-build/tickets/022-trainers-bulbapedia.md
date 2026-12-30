---
type: task
blocked_by: [002-loading-and-limits, 007-missing-items, 017-one-time-pokemon, 018-wild-places]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T20:11:19Z
---

# Ship trainer battles from Bulbapedia

## Question

The `TrainerBattle` shape, `dex.trainers`, per version group `index.json` and parts of up to 800,000 bytes, `classes.json`, the condition and number tables, and the three café, buffet and food court `facility` values.

Implements: [Trainer records](../../restore-omitted-data/tickets/019-trainer-records.md), [How Battle Café, Buffet and Food Court rewards ship](../../restore-omitted-data/tickets/039-cafe-buffet-rewards-shape.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- The Black 2 Biker Zeke example of ticket 019 builds as written.
- A rebuild never renumbers an ID.
- An unknown condition or an unrecorded conflict fails the build.
- No part passes 1 MB.

## Done when

- [ ] Every location table and team block is a battle or is listed with a reason.
- [ ] Tests above, type check and `bun run docs:check` pass
