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

Branch `t3/per-game-evolutions-h1` (forked from the first handoff at a076a0d). Audit round 0, no council yet. Tag `wfm-all-generations-031-1796511338`. Surfaced for master: file the Feebas/BDSP Meteorite PokeAPI error (task), citing the exceptions row. Fixtures build also showed spritzee>aromatisse Sachet recorded in black-white (check 61 hit, excused in history-conflicts).

Done (committed, wip): rename to `recordedIn`/`isDefault`, `absentIn` on `Evolution` (schema, records.ts TSDoc, build, integrity); `scripts/build/evolutionMods.ts` (mod pruning from `Species ?? Pokedex`, Showdown ids); `sourceErrors` + `sourceErrorKey` in `buildEvolutions`, wired in `steps.ts`; `exceptions/evolution-source-errors.json`; `checkEvolutionAbsence` (checks 60, 61) in `scripts/checks/evolutions.ts`, wired in `gate.ts`; `src/evolutionStatus.ts` + exports; goldens regenerated (`bun run golden --write --fixtures`); tests partly renamed.

Left, in order:
1. Fix failing tests (`bun test tests`): evolutionChecks prevo test (message now says "default evolution"); the "golden records (Eevee, Wurmple, Milcery)" tests and `tests/schema` (evolutionChain, spin bounds) still use old field names; `toId lint` flags `showdownId` in evolutionMods.ts (see tests/ids/toIdLint.test.ts); then `bun run docs:schema`, `bun run api-report`, `bun run release fingerprint` (then `--check`).
2. New unit tests: evolutionStatus, evolutionMods/absentIn in build, sourceErrors drop and stale, checkEvolutionAbsence.
3. Facts: extend `scripts/checks/historyFacts.ts` with kind `evolution` (id `<from>><to>`, path into `evolutionAt` view; needs chains, versionGroups mechanics, presence formes roster via `presenceIn`); add five facts to `tests/golden/history-facts.json` (Feebas ORAS, Feebas BDSP, Leafeon SwSh, Alolan Raichu, Champions).
4. Gap row 67 (`.plan/maps/all-generations/assets/gaps.md`), CONTEXT.md terms, build report facts 66.
5. Council audit (3 seats), decision report at `.plan/maps/all-generations/assets/031-per-game-evolutions-report.md`, push, PR to `wayfinder/all-generations-master`, resolution in ticket, remove this section, Timing close, DONE.

Read first: scripts/checks/historyFacts.ts, src/evolutionStatus.ts, scripts/checks/evolutions.ts (bottom), tests/ids/toIdLint.test.ts.
