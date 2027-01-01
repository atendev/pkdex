---
type: task
blocked_by: [001-za-base-experience, 003-descriptions, 005-contests-berries, 006-conquest, 008-learn-methods, 012-random-battles, 014-creature-presence-values, 015-status-rules, 016-stat-battle-rules, 019-encounter-holes, 020-raids-outbreaks, 021-shops-prices-pickups, 025-fixed-teams, 028-facility-rewards, 030-amie, 033-description-page-gaps, 035-arceus-item-descriptions, 036-appearances-pokeathlon, 041-unplaced-spawn-locations, 042-hyper-berry-donuts, 043-rule-marker-check, 044-list-editions, 046-own-spawn-locations, 047-miror-trudly-number, 048-e-reader-card-battles]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T17:57:01Z
---

# Finish NOTICE, LICENSE-DATA, limitations and README

## Question

One pass over `NOTICE`, `LICENSE-DATA`, `docs/limitations.md`, the README and `CHANGELOG.md`, in the layout the owner chose. Measure installed size and install time.

Implements: [How descriptions ship](../../restore-omitted-data/tickets/008-description-records.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- `bun run docs:check` passes and the packed README stays at or under 60,000 bytes.
- Every source in the source manifest is named in `NOTICE`.
- `NOTICE` and the README give the takedown route for game text.

## Done when

- [ ] Each new data kind has its sources, licence and gaps written down once.
- [ ] Tests above, type check and `bun run docs:check` pass
