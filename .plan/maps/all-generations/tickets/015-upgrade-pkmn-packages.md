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

Branch `t3/upgrade-pkmn-0-10-15-mods-sim`, code at `da2d512` plus this commit. Council rounds used: 0.

Done: packages pinned (dex-types by `overrides`), mods and sim added; `PKMN_PACKAGES` covers all eight, with tests; `Gmax` (renamed `Gigantamax`) and new `Legends` (4 items) map to `past`, one shared mapping for items; stale `aura-guard` crosswalk row dropped; three Z mega `revertsTo` rows dropped (shell guard held this edit, user chose Run it); three golden records updated for upstream wording. Typecheck passed before the item and table edits. Offline build passes.

Old-package baseline reproduced the committed output hashes (only PokeAPI meta, sprites commit and manifest files differ). Diff trees: `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-9990c803-1f6f65a98d3ccadb/056a3be8-318d-4e31-ab42-c2a39176fdf5/scratchpad/runs/{before,after}`, source cache `.cache/sources` in worktree `t3-9990c803-1f6f65a98d3ccadb`. If gone, rebuild baseline from `f9cafdf`.

Diff so far (`assets/015-output-diff.py`): 17 added files (aura-guard, Hidden Power moves, others unlisted), 0 removed; effect text on abilities, items, moves ("Sunny Day"→"Sun", "x"→"×", check for others); 4 items gain showdown id and availability; 5 species files change formes; indexes, meta.

Left:
1. Give every changed value a reason; verify text changes by rule, list exceptions.
2. Typecheck, `bun test tests`, `build:fixtures`, default build for `manifests/`, `generate`, `api-report`, fingerprint check, docs gates.
3. Grep docs, README, NOTICE for 0.10.11.
4. Council audit, decision report, push, PR against `wayfinder/all-generations-master`, resolution, timing close.

Read first: this ticket, `assets/015-output-diff.py`, `scripts/build/lib/availability.ts`.
