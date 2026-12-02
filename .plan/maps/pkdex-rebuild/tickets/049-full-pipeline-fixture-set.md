---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Complete the trimmed source fixture set

## Question

Surfaced by [Implement the validation gate and test suites](./034-validation-gate-and-tests.md). The determinism suite builds only four steps (types, natures, moves, abilities) from `tests/fixtures/sources/`, because the trimmed fixtures cannot satisfy the crosswalk completeness and form-resolution count checks. Extend the fixture set (or a fixture-aware crosswalk) so the full pipeline builds from fixtures, then extend the determinism suite to the whole step graph. Do not reopen decisions. Do not weaken the real gate's checks.

Done: two fixture builds of the full pipeline are byte-identical, the real build's gate is unchanged, and tests and `tsc` stay green.

## Handoff

Branch `t3/complete-trimmed-source-fixture-set` (the `wip:` commit holding this section). Audit rounds used: 0.

Done:
- Full offline build passes (`--offline --cache /home/aten/Documents/Github/pkdex/.cache/sources`, ~9s). `bun install --frozen-lockfile` run here.
- `scripts/trim-fixtures.ts <cacheDir>` writes `tests/fixtures/pipeline/*.json.gz` (680K): every 40th move's learn rows, first encounter per (location, version), pruned sprite keys and tree; other sources whole. Generated, build NOT yet tried against them.

Design: keep crosswalk, checks, steps unchanged. Test uses real `SEEDS`/`STEPS` with a fake GraphQL client over fixtures: pick `PAGED_QUERIES` spec by `rows: <table>(` plus selection; count query = row count; `get` returns meta; `fetchSpriteTree` returns spriteTree. `env.root` = temp dir symlinking exceptions, tests, NOTICE, LICENSE-DATA, package.json, bun.lock, node_modules, so reports stay out of repo. Build 1 fills a cache, build 2 runs `--offline` on it (fetch dates enter output). Compare build manifest text, `checkOutput`, file bytes.

Left:
1. Run fixture build; fix trim until gate passes (golden records, sprite gaps are likely spots).
2. Replace suite 4 in `tests/gate/pipeline.test.ts` (keep 4-step order test); set long test timeout; assert counts and all `STEPS` ran.
3. `package.json` script, `bun test tests`, `bun run typecheck`.
4. Check committed item effect text against `exceptions/text-redactions.json` (Master Ball) and spec copyright decision.
5. Council audit single-mode (exclude .gz from diff), decision report, timing close, ticket Answer (delete this section), push, PR to `wayfinder/pkdex-rebuild-master`.

Read first: `tests/gate/pipeline.test.ts`, `scripts/pipeline/build.ts`, the trim script.
