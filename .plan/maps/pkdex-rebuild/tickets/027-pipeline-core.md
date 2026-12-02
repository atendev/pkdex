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
