---
type: task
blocked_by: [001-descriptions-sources, 002-species-item-facts, 003-learnset-sources, 004-simulator-values, 005-unread-game-files, 006-place-item-gap-sources, 007-creature-battle-gap-sources, 008-description-records, 009-species-item-fields, 010-simulator-fields, 011-learnset-shape, 012-places-encounters-prices, 013-battle-values-rules, 014-package-size, 016-approved-no-licence-sources, 017-later-contest-berry-values, 018-measure-places-shops-trainers, 019-trainer-records, 020-random-battle-sets, 021-dropped-items-filter, 022-later-contest-berry-shape, 023-formula-constants, 024-random-battle-shape, 025-battle-facility-pools, 026-cooking-data, 027-cooking-data-shape, 028-aprijuice-pokebean-data, 029-battle-facility-pool-shape, 030-fixed-facility-teams, 031-pelago-refresh-data, 032-pelago-refresh-shape, 033-amie-data, 034-fixed-teams-shape, 035-meals-stalls-data, 036-amie-shape, 037-meals-stalls-shape, 038-cafe-buffet-rewards, 039-cafe-buffet-rewards-shape]
claimed_by: wfm-1798404363
claimed_at: 2026-12-28T06:52:20Z
---

# Create the build map

## Question

Turn the decisions into build tickets, following Creating a build map in .plan/README.md.

## Done when

- [x] Leftover fog cleared with the owner
- [x] Build map written and its ticket list approved

## Answer

The build map is [Restore omitted data: build](../../restore-omitted-data-build/map.md), with 32 tickets. The owner approved the list and the lookup names on 2026-12-28.

Leftover fog, settled by the owner:

- One release, after all tickets. Staged releases were excluded.
- One `NOTICE` and one `docs/limitations.md`, each with new sections. Splitting limitations into pages was excluded.

The 88 Z-A base experience values are ticket 001 of the build map. The Kee and Maranga growth unit is in no shipped file, only in a shape that was never built; build ticket 005 tests it. Publishing the prerelease needs the owner's OK in build ticket 032. Choices and audit: [report](../assets/015-build-map-report.md).
