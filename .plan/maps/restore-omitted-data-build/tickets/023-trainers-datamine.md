---
type: task
blocked_by: [022-trainers-bulbapedia]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T04:42:38Z
---

# Fill trainer teams from pret and za-textport

## Question

pret values for Generations 1 to 4 and the Z-A trainers. Measure package size after and record it.

Implements: [Trainer records](../../restore-omitted-data/tickets/019-trainer-records.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- Roxanne in Emerald has her Potions first and three Full Restores on rematch.
- A pret row that joins nothing or two things is reported and not shipped.
- `00_test_data` does not ship.
- IVs and AI flags ship only for games whose conversion is confirmed.

## Done when

- [ ] Coverage per game reads `none`, `partial` or `present`, and the size is in the ticket.
- [ ] Tests above, type check and `bun run docs:check` pass
