---
type: task
blocked_by: [029-core-entities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:40:00Z
assets: [assets/045-pokedexes-report.md]
---

# Implement Pokédexes

## Question

Split out of [Implement locations and encounters](./033-locations-and-pokedexes.md) so no ticket outgrows one session. Read only: spec.md section 11 and 13.2 (the species-pokedexes index). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the 34 PokeAPI dexes (all but `conquest-gallery`) as `{species, number}` entries under PokeAPI-name IDs, the closed `pokedex` crosswalk resource, `pokedexCoverage` per version group (`present`/`no-dex`/`not-in-sources`) with citations, and the data behind `indexes/species-pokedexes.json`. Run the section 11.7 checks. Delete `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes.

Done: Pokédexes build from the cache, pass their schema and the section 11.7 checks, golden records exist. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).

## Answer

Pokédexes are built. `scripts/build/pokedex.ts` makes the 34 PokeAPI dexes (all but `conquest-gallery`, a crosswalk drop) as `{species, number}` entries under PokeAPI-name IDs: 7,810 pairs, 164,406 bytes minified for the reverse index, largest dex 36,600 bytes. The `pokedexes` step also outputs the index data, `species-pokedexes` and per-version-group `pokedexCoverage` (30 present, `colosseum` and `xd` no-dex, from `tables/pokedex-coverage.json` with citations). Every section 11.7 check runs. `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes are deleted. `bun run test` passes 318, `tsc` is clean, and golden records are in `tests/golden/pokedexes.json`. The region check uses the version-group regions, since no `region` table is fetched. The full offline graph cannot build without the natures cache, so the step was built with `--only pokedexes`. Council single mode, 3 rounds, APPROVE at claude 8. Report: [045-pokedexes-report](../assets/045-pokedexes-report.md).

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | implement 5m, audit 2m (3 rounds) | tools 73 (6 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 143k | cost $2.59 sonnet-5-5 + $0.02 haiku-5-5
