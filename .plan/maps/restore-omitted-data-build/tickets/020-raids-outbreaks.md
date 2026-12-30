---
type: task
blocked_by: [017-one-time-pokemon]
assets: [020-raids-outbreaks-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship raids and event outbreaks

## Question

`Raid` and `EventOutbreak` with their forme indexes and lookups.

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md). Read their Answers. Do not reopen them.

## Tests

- An event index and running minimums do not ship.
- Den rows that differ only by den number are merged.
- Outbreak rows equal but for place are one row.

## Done when

- [x] `dex.encounters.raids` and `.outbreaks` answer for Sword, Shield, Scarlet and Violet.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

`Raid` and `EventOutbreak` ship as `indexes/forme-raids/` and `indexes/forme-event-outbreaks/`, read on first call by `dex.encounters.raids` and `.outbreaks`, in the shapes of ticket 012 plus `EventOutbreak.appearance`. All of it comes from PKHeX. A fix came with it: move numbers 356 to 373 had been read as XD Shadow moves, in the raid rows and in ticket 017's one-time Pokémon and event gifts, which had 51 duplicate gift events. `manifests/` still need a fresh-source build. Choices, audit and what was not checked: [report](../assets/020-raids-outbreaks-report.md).
