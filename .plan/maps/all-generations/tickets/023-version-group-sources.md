---
type: task
blocked_by: [013-assemble-the-spec, 015-upgrade-pkmn-packages]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the version group source layer

## Question

Load history sources and resolve a value per version group, with nothing shipped yet: `Dex.forGen`, the PokeAPI version-group difference against the reference group, the `@pkmn/mods` and `@pkmn/sim` mods, and upstream `gen9legends` fetched at a pinned commit into the source cache and manifest, parsed as data. Add `exceptions/history-conflicts.json` with the new key form and the known entries, the simulator-devices table, the conflict checks, the ban on patch-state mod citations and the granularity record. The `gen9legends` learnsets are parsed for presence only and never resolve a value or ship ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Read [spec.md](../spec.md) section 2, 3 and 12.2.

## Handoff

Branch `t3/version-group-source-auto-mode-3` (pushed); the `wip:` commit before this one holds the last code. No council round yet (0 of 5). Typecheck passes, `tests/history` 26 pass (full suite last run at `cea2531`: 634 pass, 11 skip).

Done: everything in `scripts/history/` from earlier threads, plus `devices.ts` and `tables/simulator-devices.json` (not wired into a step; verify the Bide and Curse citations against `moveChanges`).

Left, in order:
1. `scripts/history/compare.ts` and a `history` step in `steps.ts` (inputs: rawGames, the PokeAPI history seeds, rawSpecies, rawShowdownMod, moves, formes, species; outputs `history`, `historyFindings`, which the gate collects). Resolve all 32 groups, wire devices.
2. `exceptions/history-conflicts.json` from real output (spec 2.2, appendix G 86, 87); gap rows for `blue-japan` Blizzard and Swift. Probe with `bun run build --offline --only history`.
3. Council audit, report to `assets/023-version-group-sources-report.md`, timing close, resolution, PR.

Comparison choices proposed, not yet measured (record in the report): move power uses `hasPower` from `build/moves.ts` against PokeAPI null; `accuracy: true` equals PokeAPI null; priority, category and egg groups compare at scarlet-violet only, since PokeAPI keeps no history; category and target need `movedamageclass` and `movetarget` added to `MOVE_VALUES_SELECTION` (refetch, retrim fixtures); target needs a cited PokeAPI to `@pkmn` map. Skip H abilities before Gen 5, all abilities before Gen 3, slot S. Mods with Moves: gen1jpn, gen6xy, gen7sm, gen7letsgo, champions, gen8bdsp; species tables are named `Species`, and `mods.ts` types `Pokedex`, so check that.

Notes: `.cache/sources` is already in worktree `t3-f7c247ea-69de6309dd995951`. `scripts/trim-fixtures.ts` also rewrites `meta` and `spriteTree`; revert those.

Read first: ticket, spec 2.2, 12.2, appendix G; `scripts/history/{resolve,conflicts,pokeapiRows,mods,devices}.ts`.
