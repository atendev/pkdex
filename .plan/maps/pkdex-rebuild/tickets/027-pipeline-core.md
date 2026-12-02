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

Timing: wall 19m, active 19m, user 0s, wait 0s, blocked 0s | setup 37s, implement 15m, audit 2m (2 rounds) | tools 129 (8 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 160k | cost $4.99 sonnet-5-5 + $0.02 haiku-5-5

## Answer

The pipeline core is built on branch `t3/pkdex-027-pipeline-core`. `bun run build` runs fetch, transform (step-graph runner), validate (stub gate) and write. The wrapper, source cache (`--refresh [source]`, `--offline`), source manifest, @pkmn lockfile check, exceptions loader, staged writer, build manifest and report are in `scripts/pipeline/`. `--phase` and `build:p1..p4` are removed, and the Erratic and gimmighoul-coins typos are fixed.

- Two offline builds from the cache are byte-identical, manifests included. Their entity counts match the committed `data/` for all 12 collections. `data/` was not rewritten.
- Stubs follow the spec: the Bulbapedia evolution step, Showdown, pokesprite and pokepaste sprite URLs, and item sprites are dropped. The stub gate exempts `itemSprites` as empty by design.
- Only `manifests/source-manifest.json` is committed. The first full build creates the build manifest beside a regenerated `data/`.
- `bun test`: 144 pass, 1 fail. The failure (`getAllLearnsets - filter by generation`) also fails on the base branch. `tsc` shows only the baseline errors.
- Council (single mode, claude seat): round 1 DISAPPROVE 5, round 2 APPROVE 8. A cache-poisoning bug (a 200 response with GraphQL errors was cached) was found and fixed.

Report: [027-pipeline-core-report.md](../assets/027-pipeline-core-report.md)
