---
type: task
blocked_by: [029-core-entities, 031-evolutions, 041-moves-and-abilities]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T11:55:00Z
assets: []
---

# Implement tags and the formes index region

## Question

Implement the settled rebuild spec for this slice, split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md section 6.6, 13.4 (formes index `region`). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement species tags from source flags and curated tables (PokeAPI `legendary`/`mythical`/`baby`, @pkmn `ultra-beast` and `paradox`, the 4-entry paradox additions table, `starter` from 27 roots expanded along evolution chains), the tag exceptions file, and the `region` field of the formes index. No heuristics, and no forme or pseudo-legendary tags. Tags declare evolutions as an input of the step graph.

Done: tags build, golden records cover a starter chain and a paradox species, and the tag exception entries load through the exceptions loader. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).

## Handoff

Branch `t3/043-tags-auto-mode`. Context hit the 150k limit before the audit, so no council round has run (last audit round: 0).

**Done (committed as `wip:`).**
- `scripts/build/tags.ts` (`buildTags`, `TagTableSchema`): PokeAPI `is_legendary/is_mythical/is_baby` from the `species` seed (selection extended in `sources.ts`, `rawTypes.ts`), @pkmn `Ultra Beast`/`Paradox`, `tables/paradox-additions.json` (4), `tables/starter-roots.json` (27, expanded along chains), report-only cross-checks.
- `scripts/checks/tags.ts` (`checkTags`, wired in `build.ts`): exclusive pairs, declared-but-unused tag needs a `exceptions/tags.json` entry (file exists, empty), count reports (11 ultra-beast, 81 starter).
- `scripts/build/indexes.ts` (`buildFormesIndex`, output `formesIndex`, not written to a file yet).
- `steps.ts`: `species-formes` now outputs `speciesBase`; `pokedexes`/`evolutions` read it; new steps `species-tags` (outputs `species`, `tagFindings`), `formes-index`, `pokemon-final` (legacy pass-through). Legacy `scripts/build/tags/` deleted.
- Goldens: `tests/golden/species.json` (bulbasaur, ivysaur, charizard, gouging-fire, koraidon), `tests/golden/formes-index.json`; `golden.ts` knows `formes-index`. `tests/build/tags.test.ts` added.
- Measured: starter 81, legendary 71, mythical 23, paradox 20 (16 @pkmn + 4 table), baby 19, ultra-beast 11. No cross-check disagreements.
- 429 tests pass, `tsc` clean, offline full build passes the golden gate. `manifests/source-manifest.json` updated (species query changed, cache refetched).

**Left, in order.**
1. Council audit, single mode, round 1 (diff vs `main`, ticket question, map Notes).
2. Fix problems, up to five rounds.
3. Decision report to `.plan/maps/pkdex-rebuild/assets/043-tags-report.md`, run unslop, commit with the work.
4. Run the timing close, write the resolution in this ticket (delete this section), commit, push without force, open PR against `wayfinder/pkdex-rebuild-master` if the repo uses PRs, return DONE. Skip CI. Do not edit map.md.

**Notes for the report.** Decision: tags are a new `species-tags` step that takes `speciesBase`; flags come from the `species` seed so no new source was added; the master's cache needs a refetch of `species` (default mode fetches the missing pages). `data/` is tracked and stale, so it was not regenerated.

**Read first:** `scripts/build/tags.ts`, `scripts/pipeline/steps.ts`, `tests/build/tags.test.ts`.
