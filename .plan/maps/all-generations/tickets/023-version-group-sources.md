---
type: task
blocked_by: [013-assemble-the-spec, 015-upgrade-pkmn-packages]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the version group source layer

## Question

Load history sources and resolve a value per version group, with nothing shipped yet: `Dex.forGen`, the PokeAPI version-group difference against the reference group, the `@pkmn/mods` and `@pkmn/sim` mods, and upstream `gen9legends` fetched at a pinned commit into the source cache and manifest, parsed as data. Add `exceptions/history-conflicts.json` with the new key form and the known entries, the simulator-devices table, the conflict checks, the ban on patch-state mod citations and the granularity record. The `gen9legends` learnsets are parsed for presence only and never resolve a value or ship ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Read [spec.md](../spec.md) section 2, 3 and 12.2.

This ticket was split after four handoffs. A draft with most of the code is on branch `t3/version-group-source-auto-mode-5` at `741cf66`, and its `## Handoff` section describes the state. What is left here: sort the 157 history conflicts into comparison bugs and real differences, fix the bugs, write `exceptions/history-conflicts.json` for the real ones, fix the unused `unknown-type-chart` device row, add the `blue-japan` Blizzard and Swift gap rows, test `compare.ts`, and get the full build and tests passing. Comparing move category and target moved to [Compare move category and target by version group](./042-compare-category-and-target.md).

## Handoff

Branch `t3/version-group-source-auto-mode-5` (pushed), code at `22268ea`. No council round yet (0 of 5). Typecheck passes, `tests/history` 26 pass; full suite not rerun (last at `cea2531`: 634 pass, 11 skip) and the full build now fails until conflicts are excused.

Done: `scripts/history/*`, `compare.ts`, the `history` step (gate collects `historyFindings` by name), devices wired. Fixed: conflict IDs may hold hyphens.

Probe (`bun run build --offline --only history > <scratch>/probe.log`; findings are in that stdout, not `report.json`): 157 `history:conflict` (move power 77, forme abilities 49, move accuracy 20, forme baseStats 5, move pp 4, species eggGroups 2), 1 stale device row `unknown-type-chart` (`compare.ts` never calls `devices.damageTaken`; call it for `???` in Gens 2-4). Zero type-chart or forme-type conflicts: verify that is real.

Left, in order:
1. Triage conflicts: separate comparison bugs (power null rules, Z/Max, totem formes, Past entries) from real ones, then write `exceptions/history-conflicts.json` (spec 2.2, appendix G 86, 87); gap rows for `blue-japan` Blizzard and Swift.
2. Tests for `compare.ts`; check `bun test tests` (fixture build runs the new step).
3. Add `movedamageclass` and `movetarget` to `MOVE_VALUES_SELECTION` for category and target (cited target map; refetch, retrim fixtures, revert `meta` and `spriteTree`). Verify Bide and Curse device citations.
4. Council audit, report `assets/023-version-group-sources-report.md`, timing close, resolution, PR.

Choices for the report: priority and egg groups compare at scarlet-violet only; PokeAPI null pp is skipped; H abilities from Gen 5, abilities from Gen 3, slot S skipped.

Notes: `.cache/sources` copied into worktree `t3-42a1ad92-22ed752bc0ea0136`; run `bun install --frozen-lockfile` in a new one.

Read first: ticket, `scripts/history/compare.ts`; spec 2.2, 12.2, appendix G only. Do not reread the other history modules unless needed.
