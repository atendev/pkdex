---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T05:12:00Z
assets: []
---

# Implement the pipeline core

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 2, 12.1, 12.2, 12.4, 12.6 and the CLI flags of 12.1. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Replace the phase-numbered build in `scripts/` with the four-stage pipeline: the single GraphQL wrapper (timeout, retries, paging, count equality), the gitignored `.cache/sources/` source cache with `--refresh` and `--offline`, the committed source manifest, the lockfile check for @pkmn, the step-graph runner (named inputs/outputs, cycle = error, `--only <step>`), the exceptions-file loader (section 12.4), the staged write with rename swap, the build manifest and the build report. Fetch covers PokeAPI GraphQL (incl. full learnsets, `machine`, sprite tree and pinned SHA). Remove `--phase` and the `build:p1..p4` scripts. Steps may be stubs that carry today's data through until later tickets replace them. Land the section 1.1 bug fixes that survive (Erattic and gimmmighoul-coins typos, if the code still exists).

Done: `bun run build` runs fetch, transform (graph runner), validate (schema-less stub gate is fine), write; the cache modes work; a second run from cache gives byte-identical output; unit tests for the wrapper, runner, cache and writer pass. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Handoff

Branch `t3/pkdex-rebuild-027-pipeline-core`. Last SHA: see `git log -1` (wip commit). Audit round: 0, no council yet. Tag `wfm-pkdex-rebuild-027-1796188013`. Single-mode council (Claude seat only), no CI, commit gate automatic, report to `assets/027-pipeline-core-report.md`.

Baseline before my work: 78 tests pass, 1 fails (`learnsets > getAllLearnsets - filter by generation`, count>=100 got 96, deleted by 034), tsc has 2 `EggGroup` errors plus missing `bun:test` types. Not mine to fix.

Done (uncompiled, untested): `scripts/pipeline/{hash,cache,graphql,sources}.ts`, `scripts/utils/pokeapi.ts` moved to `scripts/pipeline/rawTypes.ts` (types only, plus `RawMachine`). Callers of `@utils/pokeapi` (build steps, `scripts/research/learnset-census.ts`) are broken until migrated.

Left, in order:
1. `lockfile.ts` (@pkmn check vs bun.lock), `exceptions.ts` (12.4 loader), `runner.ts` (step graph, seeds lazy, cycle error, `--only`, deepFreeze outputs), `writer.ts` (stage `<out>.staging`, rename swap, stale cleanup), `manifest.ts` (source manifest and build manifest in committed `manifests/`), `report.ts` (`.cache/reports/report.{json,md}`), `cli.ts` (`--refresh [source]`, `--offline`, `--only`, `--out`, reject `--phase`).
2. Convert build steps to in-memory (`writeDataFile`/`loadJson` out, inputs in, return data, `structuredClone` before mutating): pokemon, moves, abilities, items, natures, types, games, pokedex, locations, evolutions (drop `buildEvolutionSupplement`, leave `bulbapedia.ts`/cheerio for 031), learnsets, supplement, tags (TagBuilder takes collections), sprites (PokeAPI refs only, no HEAD probes), itemSprites (`{}` stub). Replace `localeCompare` in pokemon sort.
3. Graph in `scripts/pipeline/steps.ts`, `scripts/index.ts` as four-stage orchestrator, stub validate gate (source completeness, nonempty outputs), remove `--phase` and `build:p1..p4`, fix `Erattic` (pokemon.ts:129) and `gimmmighoul-coins` (src/types/evolution.ts:18,37; check data/ and src).
4. Verify query validity live (`pokemondexnumbers(order_by:{id:asc})` may be invalid, `machine` verified OK). Build into a temp `--out`, never rewrite `data/` (old learnset format is 169 MB). Second run `--offline` byte-identical.
5. Tests in `tests/pipeline/` (wrapper, runner, cache, writer, exceptions), replace `tests/pokeapi-paging.test.ts`.
6. Council audit single-mode, decision report, DONE commit, push, PR to `wayfinder/pkdex-rebuild-master`.

Files to read first: `scripts/pipeline/*.ts`, `scripts/index.ts`, `scripts/build/*.ts`, spec sections 12.1, 12.2, 12.4, 12.6.
