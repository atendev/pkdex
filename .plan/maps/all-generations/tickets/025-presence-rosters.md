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

Branch `t3/presence-rosters-pickup-3` (pushed). Audit round: 0 (no council yet). node_modules: `ln -s /home/aten/projects/pkdex/node_modules node_modules`. Probe scripts must live under `scripts/`; delete after.

**Done (wip commits):** `tables/presence-coverage.json`, `scripts/presence/coverage.ts`, `presenceCoverage` on version groups (733 tests then), empty `exceptions/presence-unknown.json` (key `forme|move|ability|item:<id>:<vg>:unknown|present`, citation in `reason`). NEW this pass: `scripts/presence/rosters.ts` (pure `buildRosters`, `parsePresenceKey`, `exceptionKey`, `PresenceEntity {id, showdown?, introducedIn?, type?, gameGenerations?}`, DLC copy via `dlcBase`), `scripts/presence/sources.ts` (`createVerdict(ctx:{za})`, `createScope()`, `verdictOf`; G-Max present only gen 8, Let's Go formes from FormatsData, Legends: Arceus FormatsData, Z-A from `readZaMod`, Shadow moves by `type==='shadow'`, BDSP item scope = mod Items table), `tests/presence/rosters.test.ts` (13 pass, tsc clean).

**Left, in order:**
1. `presence` step in `scripts/pipeline/steps.ts` (inputs: formes, moves, abilities, items, versionGroups, presenceCoverageTable, rawShowdownMod, rawItems for `itemgameindices[].generation_id`; load `presence-unknown` exceptions via `loadExceptions`; DLC bases: the-isle-of-armor, the-crown-tundra -> sword-shield; the-teal-mask, the-indigo-disk -> scarlet-violet; mega-dimension -> legends-za). Outputs `presence`, `presenceCounts` (`presence.<vg>.<kind>` = present length), `presenceComparisons`, `presenceFindings`. Run before `history`; append comparisons to `built.comparisons` there. `build.ts` line ~132: merge `presenceCounts` into `extras`. Add `presence: 'presence/'` to `OUTPUT_FILES`; `put('presence/{vg}.json')` in `layout.ts`; `OUTPUT_SCHEMAS.presence` (record, strict roster schema); unlisted-output test in `tests/gate/`.
2. `scripts/checks/presence.ts`: spec App. A B checks 20-23, 25, 27-32 (`availability` equality with `Gigantamax`->past; DLC byte-equality; Z-A: PokeAPI `legends-za` forme/move vs `readZaMod` as one comparison excused by `forme:<id>:legends-za:present` or a history-conflicts entry; Nihil Light cited `present` entry in `exceptions/presence-unknown.json`; check 22 learnset-row rule; shadow check 31; old-only crosswalk rows 28). PokeAPI item conflicts: `item:<id>:presence:<reference group>`.
3. Roster goldens: `tests/golden/presence.json` unit-tested (not in gate set; add to `UNIT_TESTED` in pipeline.test.ts), gap rows 24/34 in `assets/gaps.md`.
4. No `generate` unless `data/` really built. Then council audit, `assets/025-presence-rosters-report.md`, record resolution, `wf-time.py close`, push. Risk to report: real build may need `history-conflicts` presence entries for items (cannot measure offline).
