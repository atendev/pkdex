---
type: task
blocked_by: [029-core-entities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement types, natures and the core entity checks

## Question

Split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 4, 6.1 to 6.3, 12.4, 12.7 (golden fixtures). 029's branch holds the crosswalk entries, `resolveFormRow`, the `types` and `natures` PokeAPI sources, and a `## Handoff` section describing what remains. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Rewrite the `types` and `natures` steps (type chart, natures with stat effects, the two type drops) and register them in the graph. Write the absent-field exceptions file and the checks module for species, formes, types and natures, including the 040 count assertions (1,343 default rows: 1,236 exact, 14 entry, 93 inherited; 236 non-default: 120 exact, 64 entry, 52 drops) wired into `stubValidate`. Add golden records for each of these entities (a Gen 1 species, a mega, a regional form, a gender-fixed species) and unit tests.

Done: types and natures build from the cache and pass their schemas, the checks run in the stub gate, golden records and tests exist, `bun test` and `tsc` (heap 12000) are green.

## Carried over from 029, 041 and 042

Add these when implementing, they were surfaced by the merged tickets:

- Exceptions entries for 53 `evYield`/`baseExperience` absences (49 Z-A megas, 4 Ogerpon Tera), 4 `height` (Ogerpon Tera) and `weight` on Eternatus-Eternamax. Gmax weight is excused by a validator rule.
- `exceptions/forme-fixed-gender.json` (Oinkologne-F, PokeAPI gender_rate 0 contradicts spec 4.5): `build.ts` loads its own copy of the exception set, so share one set with the checks module to avoid a false stale-entry report.
- The weight cross-check against PokeAPI needs `weight` in the pokemon query, which is not fetched yet.
- Three egg-group cross-check notes sit in `coreNotes` as report-only.
- Wire the item checks of 042 and the move and ability checks of 041 into the stub gate if they are not already, and decide whether the gate flags Nihil Light's missing `effect` and `shortEffect`.
- `tagStep` in `scripts/pipeline/steps.ts` still reads the removed `bag.itemsBase` key; tidy it (ticket 043 owns tags).

