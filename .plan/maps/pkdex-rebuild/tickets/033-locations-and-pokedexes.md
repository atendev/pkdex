---
type: task
blocked_by: [029-core-entities]
claimed_by:
claimed_at:
assets: []
---

# Implement locations, encounters and Pokedexes

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 10 and 11. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement Location, Location area and Encounter entities with per-game coverage status and cited gaps, the 34 PokeAPI dexes as `{species, number}` entries under PokeAPI-name IDs, the closed `pokedex` crosswalk, `pokedexCoverage` per version group, and `species-pokedexes` data. Delete `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes.

Done: both entity families build, validator checks of sections 10.4 and 11.7 run, golden records exist. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.
