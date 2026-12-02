---
type: task
blocked_by: [029-core-entities]
claimed_by:
claimed_at:
assets: []
---

# Implement types, natures and the core entity checks

## Question

Split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 4, 6.1 to 6.3, 12.4, 12.7 (golden fixtures). 029's branch holds the crosswalk entries, `resolveFormRow`, the `types` and `natures` PokeAPI sources, and a `## Handoff` section describing what remains. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Rewrite the `types` and `natures` steps (type chart, natures with stat effects, the two type drops) and register them in the graph. Write the absent-field exceptions file and the checks module for species, formes, types and natures, including the 040 count assertions (1,343 default rows: 1,236 exact, 14 entry, 93 inherited; 236 non-default: 120 exact, 64 entry, 52 drops) wired into `stubValidate`. Add golden records for each of these entities (a Gen 1 species, a mega, a regional form, a gender-fixed species) and unit tests.

Done: types and natures build from the cache and pass their schemas, the checks run in the stub gate, golden records and tests exist, `bun test` and `tsc` (heap 12000) are green.
