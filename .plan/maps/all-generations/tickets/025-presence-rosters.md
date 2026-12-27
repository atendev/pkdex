---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source, 049-presence-checks, 050-presence-golden-and-gaps]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build presence rosters

## Question

Ship `presence/{vg}.json`, the presence coverage table, `exceptions/presence-unknown.json`, `presenceCoverage` on version groups, `scripts/checks/presence.ts`, the `availability` check, the DLC equality check, old-only entities and their crosswalk rows, the `OUTPUT_SCHEMAS` entry and the unlisted-output test, `presence.<vg>.<kind>` shrink counts and the roster goldens. Add the check that fails when PokeAPI `legends-za` lists a forme or move the `gen9legends` mod marks absent without an exception, with Nihil Light's cited `present` entry ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Add gap rows, which no check matches ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 6 and 10.2, and Appendix A section B.

## Answer

Presence rosters ship for every version group: `presence/{vg}.json` from `@pkmn` with PokeAPI item game indexes, the cited `tables/presence-coverage.json` and `presenceCoverage` on version groups, `exceptions/presence-unknown.json` (seven Platinum-debut formes and Nihil Light as a cited `present` move), checks 20 to 23, 28 to 31 and the Z-A listing check in `scripts/checks/presence.ts`, `presence.<vg>.<kind>` counts and the golden. Item conflicts compare only at reference groups, where `@pkmn` lists the item and PokeAPI indexes it only for other generations; an item PokeAPI never indexes is no conflict, and a PokeAPI-indexed item `@pkmn` lacks is the `presence:item-indexed-only` report. Legends: Arceus moves come from its learnsets and stay absent when `introducedIn` is later than the group (24 Hisui moves, left to a follow-up ticket). A `presence-unknown.json` entry counts as used only when it changes its cell, so a redundant one is reported stale (tested).

Council: approved in round 3 of this close-out (claude 8, gemini 8, gpt 9; rounds 1 and 2 had fixes). Report: [decision report](../assets/025-presence-rosters-report.md).

## Split

Four threads handed off, so the ticket is too big for one. The roster builder, source reader, pipeline step, layout, schema and unlisted-output test are on the master branch. [Build the presence checks](./049-presence-checks.md) and [Add the presence golden and gap rows](./050-presence-golden-and-gaps.md) carry the rest of the build. This ticket now closes last: the council audit, the decision report, the resolution and the timing close.

Timing: wall 2h01m, active 37m, user 0s, wait 2m, blocked 0s | setup 49s, implement 21m, audit 16m (3 rounds) | tools 286 (19 subagent) | limits 0, compactions 0, handoffs 5 | ctx peak 156k | cost $9.19 sonnet-5-5 + $0.05 haiku-5-5
