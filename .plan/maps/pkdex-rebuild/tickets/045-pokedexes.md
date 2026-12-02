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

## Handoff

Branch `t3/pkdex-rebuild-045-pokedexes`, last commit is the `wip: 045 ...` commit (see `git log -1`). Audit round count: 0 (no council run yet). Context hit 140k during the build, so it was handed off before the audit.

Done:
- `scripts/build/pokedex.ts` rewritten: `buildPokedexes` makes the 34 records, `pokedexes/index.json` data, the `species-pokedexes` reverse index and per-version-group `pokedexCoverage`. It runs every section 11.7 check, throws one combined error, and checks the file cap. `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes are deleted (`src/types/pokedex.ts`; `Dex.getPokedex` in `src/dex/index.ts` lost its `includeDLC` arg).
- `pokedexes` step in `scripts/pipeline/steps.ts` (inputs rawPokedexes, rawGames, species). Outputs `pokedexes`, `pokedexIndex`, `speciesPokedexes`, `pokedexCoverage`, `pokedexNotes`. `OUTPUT_FILES` gets `species-pokedexes.json` and `pokedex-coverage.json`.
- Data: crosswalk drop for `conquest-gallery`, `tables/pokedex-coverage.json` (colosseum, xd, no-dex), `exceptions/pokedex-numbering.json` (champions), `pokedex:national:introducedIn` in `exceptions/absent-fields.json`. `PokedexSchema` entry number min is now 0 (Unova starts at 0).
- Verified from the cache: 34 dexes, 7,810 pairs, 164,406 bytes minified, largest dex 36,600 bytes, 30 present and 2 no-dex. `bun run test` 318 pass, `tsc` clean.
- Tests `tests/build/pokedex.test.ts` (27) and golden `tests/golden/pokedexes.json`.

Left, in order:
1. Run `bun run build --offline` once for the whole graph, then `git checkout data manifests`.
2. Council audit, `single-mode`, on the diff. Rounds 1 to 5.
3. Decision report to `.plan/maps/pkdex-rebuild/assets/045-pokedexes-report.md`, then unslop.
4. Timing close, resolution in the ticket (delete this section), commit, push, PR against `wayfinder/pkdex-rebuild-master`, return DONE.

Judgment calls for the report: region set comes from rawGames version group regions (no `region` table is fetched); the coverage table cites PokeAPI URLs; README still mentions `regional-*` dexes and `includeDLC` (ticket 037 rewrites it); legacy `src/dex` client left broken-ish until 036.

Open council problems: none yet. Files to read first: `scripts/build/pokedex.ts`, `scripts/pipeline/steps.ts` (pokedexes step), `tests/build/pokedex.test.ts`.
