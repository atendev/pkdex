---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Upgrade @pkmn to 0.10.15 and add @pkmn/mods and @pkmn/sim

## Question

Pin every `@pkmn` package to exactly 0.10.15 and add `@pkmn/mods` and `@pkmn/sim` as devDependencies, as [Decide source authority for historical values](./004-source-authority-and-conflicts.md) settled. The move is untested and takes `@pkmn/types` from 4 to 5. It lands before any history work, with a reviewed diff of the output and a recorded reason for every changed value.

## Handoff

Branch `t3/upgrade-pkmn-0-10-15-mods-sim-cont` (tip is this commit, code at `786d20b`). Last council round used: 1 (not approved).

Done: build, refit, Hidden Power leak fixed (`placeholderFor`), reason record `assets/015-changes.md`, upstream check script. On `786d20b`: typecheck, `bun test tests` (594 pass, 1 skip), fingerprint, declarations, docs gates, offline build, fixture build, generate, api-report all clean.

Round 1 seats: gpt APPROVE 9, no problems. claude DISAPPROVE 7. gemini no reply, cancelled at handoff.

Claude's open problems:
1. blocking: record gives no reason for `@pkmn/sets` 6.0.0, `streams` 1.1.0 (and `types` 5.0.0) not being 0.10.15. Facts: own version lines; `sim` depends on `sets ^6.0.0`, `streams ^1.1.0`; `sets` and `dex-types` need `types ^5.0.0`. Pinned by `bun.lock`, checked by `PKMN_PACKAGES`.
2. blocking: no reason row for `overrides` `@pkmn/dex-types` 0.10.15 (others depend on it as `^0.10.15`).
3. minor: record was untracked; fixed by this commit.
4. minor: `weather()` in `015-upstream-check.mjs` has a no-op Sandstorm replace; use `Snowscape` to `Snow` only, rerun.
5. minor: `scripts/build/species.ts:81` duplicates `availabilityOf` without `Legends`; reuse `lib/availability.ts` or decline.

Left: fix those, new council (round 2 on), decision report `assets/015-upgrade-pkmn-packages-report.md`, PR against `wayfinder/all-generations-master`, Answer, timing close.

Upstream check inputs: before tree under `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-9990c803-1f6f65a98d3ccadb/056a3be8-318d-4e31-ab42-c2a39176fdf5/scratchpad/runs/before`; old dex in worktree `t3-9bc07e40-a7470225ca52d039/node_modules/@pkmn/dex/build/index.mjs`. Source cache: `.cache/sources` in this worktree.

Read first: this section, `assets/015-changes.md`.
