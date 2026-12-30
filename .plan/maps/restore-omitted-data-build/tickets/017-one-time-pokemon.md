---
type: task
blocked_by: [002-loading-and-limits, 004-species-item-fields]
assets: [017-one-time-pokemon-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T14:38:33Z
---

# Ship one-time Pokémon and event gifts

## Question

`SpecialEncounter` from PKHeX tables and Bulbapedia, the location join table, `ShadowPokemon.places`, the extra `Forme.events` rows and fields, Champions gifts.

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- An unknown field in a PKHeX table fails the build; no name or trainer name is read.
- A location number with no join ships the row without `location`.
- Suicune has two Shadow rows.
- The two out-of-date notes on trades and one-time Pokémon are rewritten.

## Done when

- [x] `dex.encounters.special` answers for every source in ticket 012's accepted table.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

`dex.encounters.special` ships from PKHeX's tables and Bulbapedia, with `tables/pkhex-locations.json` as the location join table. `ShadowPokemon.places`, the PKHeX event gifts and the Champions gifts with `statPoints`, `startDate` and `endDate` ship too. The new index is 448 KB in 655 files, the largest 5 KB, and no size limit changed.

Choices and doubts: [report](../assets/017-one-time-pokemon-report.md) (decided in auto mode). Gaps are listed in `docs/limitations.md`, the largest being location numbers that join to no place, such as most of Legends: Z-A. `manifests/` still need a fresh-source build.
