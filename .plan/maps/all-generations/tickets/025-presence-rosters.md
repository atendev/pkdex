---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build presence rosters

## Question

Ship `presence/{vg}.json`, the presence coverage table, `exceptions/presence-unknown.json`, `presenceCoverage` on version groups, `scripts/checks/presence.ts`, the `availability` check, the DLC equality check, old-only entities and their crosswalk rows, the `OUTPUT_SCHEMAS` entry and the unlisted-output test, `presence.<vg>.<kind>` shrink counts and the roster goldens. Add the check that fails when PokeAPI `legends-za` lists a forme or move the `gen9legends` mod marks absent without an exception, with Nihil Light's cited `present` entry ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Add gap rows, which no check matches ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 6 and 10.2, and Appendix A section B.

## Handoff

Branch `t3/build-presence-rosters-auto-mode`. Context hit the limit at about 134k after exploring. Audit round: 0 (no council yet).

**Done (committed as wip):**
- `tables/presence-coverage.json` (32 groups x formes/moves/abilities/items, cited), schema and `checkCoverageTable`/`coverageStates` in `scripts/presence/coverage.ts`.
- `presenceCoverage` on version groups: `scripts/schema/world.ts`, `src/records.ts`, `buildVersionGroups` 4th arg, steps `presence-coverage-table` and `version-groups` (finding `presence-coverage`), docs page, API report, fingerprint, CHANGELOG, tests `tests/build/presenceCoverage.test.ts`. 733 tests pass, typecheck clean.
- Empty `exceptions/presence-unknown.json`. ExceptionEntry only allows `key, reason, added`, so encode as key `forme:<id>:<vg>:unknown|present` with the citation in `reason`.

**Left, in order:**
1. `scripts/presence/` roster builder: per group, mainline = `loadBase(gen)` (`scripts/history/base.ts`, `held()` drops Future); sub-mods via `PKMN_MODS` (`scripts/history/mods.ts`: Pokedex/FormatsData/Learnsets); Z-A and Mega Dimension via `readZaMod` (`scripts/history/zaMod.ts`); DLC groups copy the base game; Shadow moves from PokeAPI for colosseum/xd; `unknown` = exception entries + outside partial scope; BDSP non-battle items unknown; Champions/abilities sources unverified.
2. `presence/{vg}.json` layout in `scripts/pipeline/layout.ts` (`put`), `presence` step in `scripts/pipeline/steps.ts`, `OUTPUT_SCHEMAS` entry in `scripts/checks/schema.ts` plus the unlisted-output test (every output bound or listed), `presence.<vg>.<kind>` counts in `countExtras`, roster goldens in `tests/golden/`.
3. `scripts/checks/presence.ts`: spec Appendix A section B checks 20-23, 25, 27-32; `availability` equality (21, `Gigantamax` -> `past`); DLC byte-equality (29); Z-A check (PokeAPI `legends-za` forme or move absent in mod fails unless excused, Nihil Light as `present` entry); old-only entities and `crosswalk` rows (28); gap rows 24/34 in `assets/gaps.md` (no check matches them).
4. Do NOT run `generate` unless `data/` was really built. No network in this sandbox, so use fixtures.
5. Council audit, decision report `assets/025-presence-rosters-report.md`, record resolution, `wf-time.py close`, push.

Read first: spec.md sections 6, 10.2, Appendix A B; `scripts/pipeline/steps.ts` history step; `scripts/checks/mechanics.ts` as the pattern.
