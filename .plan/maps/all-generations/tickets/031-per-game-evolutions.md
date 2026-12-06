---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build per game evolutions

## Question

Rename `versionGroups` to `recordedIn` and `current` to `isDefault`, store `absentIn`, add the shared edge-status derivation, the mod pruning and reference checks, `exceptions/evolution-source-errors.json` with the Feebas row, and the five evolution history facts. File the PokeAPI error only after asking the user. Read [spec.md](../spec.md) section 7, and Appendix A section D.

Constraint from 055: `exceptions/evolution-source-errors.json` must load through `loadExceptions` and call `allows` per row, or the stale-entry check reports every entry stale.

## Handoff

Branch `t3/per-game-evolutions`, base 7736b95. No code written yet; thread 1 only explored. Audit round 0. Tag `wfm-all-generations-031-1796511338`. node_modules symlink made in the worktree.

Plan, in order (one thread each for 1-2, split into sub-tickets if a third is needed):
1. Rename `versionGroups` to `recordedIn`, `current` to `isDefault`, add `absentIn: Id[]` (sorted, required) on `Evolution`. Edit `scripts/schema/evolution.ts`, `src/records.ts` (~1062-1114, TSDoc `@source`), `scripts/build/evolutions.ts` (217-220, 266), `scripts/checks/evolutions.ts` (75-104), tests `evolutionChecks`, `evolutions`, `schema`, `client/fixture.ts`, `ids/cleanDataset.ts`, then `bun run golden --write` for `tests/golden/evolutions.json`, `bun run docs:schema`, `bun run api-report`, `release fingerprint`.
2. `exceptions/evolution-source-errors.json` (key `feebas>milotic|trade|<conditions JSON>|brilliant-diamond-shining-pearl`; fixture row id 705, held item meteorite). The evolutions step loads it with `loadExceptions('evolution-source-errors')`, drops a matching row, calls `allows`. Reason says the upstream issue is not filed (surfaced). Absent file stays quiet.
3. Mod pruning in the evolutions step into `absentIn`: Let's Go, BDSP and Legends: Arceus mods from `scripts/history/mods.ts` `PKMN_MODS[group].data.Pokedex`. Edge is dropped when the from forme's `evos` lacks the to forme, or the to forme's `prevo` differs (match on `toID`, via `sourceIds.showdown`). Today only BDSP eevee and nine Legends: Arceus entries have them.
4. `src/evolutionStatus.ts` shared derivation (mechanic, then forme presence from roster, then absentIn; absent beats unknown at step 3; `recorded`), exported in `src/exports.ts`, unit tests.
5. Checks 60 and 61 in `scripts/checks/evolutions.ts`, called from `scripts/checks/gate.ts` with `history-conflicts` `allows` (`evolution:<from>><to>:absentIn:<vg>` and `...:ref.<kind>.<id>:<vg>`); check 61 reads `data.get('presence')`. Facts: extend `scripts/checks/historyFacts.ts` with kind `evolution`; add the five facts to `tests/golden/history-facts.json`. Gap row 67, CONTEXT.md terms, build report facts 66.
6. Council audit (3 seats), report, PR to `wayfinder/all-generations-master`.

Surfaced for the master: file the Feebas/BDSP Meteorite PokeAPI error (type task), citing the exceptions row. Check 59 already exists (`mechanics:evolution-prevo`).

Read first: this ticket, spec.md section 7 and Appendix D, `scripts/build/evolutions.ts`, `scripts/pipeline/steps.ts` 236-262, `scripts/pipeline/exceptions.ts`, `scripts/checks/stale.ts`.
