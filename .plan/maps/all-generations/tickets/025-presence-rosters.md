---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source, 049-presence-checks, 050-presence-golden-and-gaps]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build presence rosters

## Question

Ship `presence/{vg}.json`, the presence coverage table, `exceptions/presence-unknown.json`, `presenceCoverage` on version groups, `scripts/checks/presence.ts`, the `availability` check, the DLC equality check, old-only entities and their crosswalk rows, the `OUTPUT_SCHEMAS` entry and the unlisted-output test, `presence.<vg>.<kind>` shrink counts and the roster goldens. Add the check that fails when PokeAPI `legends-za` lists a forme or move the `gen9legends` mod marks absent without an exception, with Nihil Light's cited `present` entry ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Add gap rows, which no check matches ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 6 and 10.2, and Appendix A section B.

## Handoff

Branch `t3/presence-rosters-pickup-4` (pushed, wip at `9c5d9c3`; fourth thread). Audit round: 0 (no council yet). node_modules: `ln -s /home/aten/projects/pkdex/node_modules node_modules`. Probe scripts must live under `scripts/`; delete after. 748 tests pass, tsc clean.

**Done (wip commits):** coverage table, `presenceCoverage`, empty `exceptions/presence-unknown.json`, `scripts/presence/{rosters,sources,coverage}.ts`, `tests/presence/rosters.test.ts`. NEW: `scripts/presence/build.ts` (`buildPresence`, `DLC_BASE`; outputs rosters, `presence.<vg>.<kind>` counts, PokeAPI item comparisons, exception findings); `presence` step in `steps.ts` (before `history`, which takes `presenceComparisons`); `presence: 'presence/'` in `OUTPUT_FILES`; `build.ts` merges `presenceCounts` into extras; `presence/{vg}.json` in `layout.ts`; `PresenceRosterSchema` + `OUTPUT_SCHEMAS.presence`; `tests/gate/output-schemas.test.ts` (unlisted-output test); 12 `item:<id>:presence:<ref group>` entries in `exceptions/history-conflicts.json`.

**Decision to report:** item presence conflicts compare only at reference groups, and only where `@pkmn` lists the item and PokeAPI has no game index (PokeAPI-indexed, `@pkmn`-absent items are a `report` finding `presence:item-indexed-only`, since 270+ in SV alone are game data, not battle legality). A real build may need more entries in `history-conflicts.json` (cannot measure offline).

**Left, in order (independent split points marked):**
1. [Ticket A] `scripts/checks/presence.ts`, wired into the `presence` step findings: spec App. A B checks 20 (no entity present before its `introducedIn`), 21 (`availability` exact vs SV: standard/unobtainable iff present, `Gigantamax`->past), 22 (learnset-row rule via `rawLearnsets`, non-reference groups, DLC via base), 23 (Giratina-Origin, Shaymin-Sky, Rotom appliances need entries), 28 (old-only entities and `crosswalk/item-pkmn-only.json` rows), 29 (DLC byte-equal), 30 (roster shape), 31 (shadow: present only in colosseum/xd), Z-A check (PokeAPI `legends-za` formes/moves vs `readZaMod`, excused by `forme:<id>:legends-za:present` or a history-conflicts entry) and Nihil Light cited `present` entry in `presence-unknown.json`. Unit tests with fixtures.
2. [Ticket B] `tests/golden/presence.json` (unit-tested: add to `UNIT_TESTED` in `tests/gate/pipeline.test.ts`), test of `buildPresence`, gap rows 24/34 in `assets/gaps.md`.
3. [Ticket C, always last] Council audit, `assets/025-presence-rosters-report.md`, record resolution, `wf-time.py close`, delete this section. No `generate` unless `data/` was really built.

Read first: `scripts/presence/build.ts`, `scripts/pipeline/steps.ts` lines 361-380, spec lines 175-180, 408-422.

## Split

Four threads handed off, so the ticket is too big for one. The roster builder, source reader, pipeline step, layout, schema and unlisted-output test are on the master branch. [Build the presence checks](./049-presence-checks.md) and [Add the presence golden and gap rows](./050-presence-golden-and-gaps.md) carry the rest of the build. This ticket now closes last: the council audit, the decision report, the resolution and the timing close.
