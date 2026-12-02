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

Branch `t3/pkdex-rebuild-027-pipeline-core-1` (new branch from e5f594c; old branch held by another worktree). Last SHA: `git log -1` (wip commit). Audit round: 0, no council yet. Tag `wfm-pkdex-rebuild-027-1796188013`. Single-mode council (Claude seat only), no CI, commit gate automatic, report to `assets/027-pipeline-core-report.md`, PR to `wayfinder/pkdex-rebuild-master`.

Baseline: tsc has 2 `EggGroup` errors (supplement.ts:108-109) plus missing `bun:test` types, not mine. One old learnset test failed before my work, and `tests/pokeapi-paging.test.ts` is deleted.

Done (tsc clean apart from baseline): all of `scripts/pipeline/` (cache, graphql, sources, lockfile, exceptions, runner, writer, manifest, report, cli, steps, build), `scripts/index.ts` four-stage entry, steps converted to in-memory (`scripts/build/*`), tag builders take inputs via `TagInputs`, `--phase` and `build:p1..p4` gone, Erratic and gimmighoul-coins fixed, learnset-census script and old utils write/read/sprites removed, bulbapedia step dropped (`bulbapedia.ts` and cheerio left for 031), sprites step is PokeAPI-only, `itemSprites` is `{}`. Tests written, never run: `tests/pipeline/{helpers,graphql,cache,runner}.test.ts`.

Live: full fetch worked, `.cache/sources/` holds every query (47 files, 1m30s). First full build failed only on stub gate "itemSprites is empty".

Left, in order:
1. Remove `itemSprites` from `OUTPUT_FILES` (steps.ts) or exempt it from the empty check in `stubValidate` (build.ts). Rerun `bun run scripts/index.ts --offline --out /tmp/pkdex-t1/out1`, then `out2`. `diff -r` them, and compare `<out>.manifests` hashes. Never write `data/` (old learnset output is huge).
2. Write tests: `writer.test.ts` (swap, failure keeps previous output, stale staging cleaned), `exceptions.test.ts`, `lockfile.test.ts`, `cli.test.ts`, `build.test.ts` (runBuild with fake steps, seeds and client, report on failure, `--only` writes nothing, byte-identical second run). Run `bun test tests/runner.test.ts tests/pipeline`.
3. `.gitignore` already has `.cache`. Commit `exceptions/` only if needed. Do not commit `manifests/` from a test build; decide if the real `manifests/source-manifest.json` and `build-manifest.json` come from a default build into `/tmp` then copy (the data/ tree must stay untouched).
4. Council audit single-mode, decision report (unslop), DONE commit, push, PR.

Read first: `scripts/pipeline/build.ts`, `steps.ts`, `tests/pipeline/helpers.ts`, spec 12.1 to 12.6.
