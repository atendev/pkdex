---
type: task
blocked_by: [029-core-entities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:40:00Z
assets: []
---

# Implement Pokédexes

## Question

Split out of [Implement locations and encounters](./033-locations-and-pokedexes.md) so no ticket outgrows one session. Read only: spec.md section 11 and 13.2 (the species-pokedexes index). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the 34 PokeAPI dexes (all but `conquest-gallery`) as `{species, number}` entries under PokeAPI-name IDs, the closed `pokedex` crosswalk resource, `pokedexCoverage` per version group (`present`/`no-dex`/`not-in-sources`) with citations, and the data behind `indexes/species-pokedexes.json`. Run the section 11.7 checks. Delete `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes.

Done: Pokédexes build from the cache, pass their schema and the section 11.7 checks, golden records exist. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).
