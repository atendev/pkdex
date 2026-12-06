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

Branch `t3/version-group-source-auto-mode-2` (pushed); the `wip:` commit before this one holds the last code. No council round yet (0 of 5). Typecheck passes, full suite 634 pass, 11 skip.

Done in `scripts/history/`: `groups`, `pokeapiDifference`, `resolve`, `granularity`, `conflicts`, `mods` (`@pkmn/mods` and `@pkmn/sim`), `base` (`Dex.forGen`), `zaMod` (presence, mega stats), `showdownSource`, `showdownData`, `pokeapiRows` (groups and order, move changes, past stats, types, abilities, type chart). Pipeline: eight PokeAPI history queries, `rawShowdownMod` seed, `showdown` source group, manifest `showdown` and `champions` entries, fixtures. No build step reads the new seeds yet.

Left, in order:
1. Simulator-devices closed table and check (spec 2.2): `???` type, `accuracy: true`/`null`/`100` transform, empty `???` chart, `Future` entries (`base` already hides them).
2. History build step in `steps.ts`: PokeAPI vs `@pkmn` at reference groups, mod vs difference. PokeAPI has history only for move power, pp, accuracy, type; decide and record how priority, target and category are compared. Egg groups too.
3. `exceptions/history-conflicts.json` from real output (spec 2.2, appendix G 86, 87); `gen1jpn` entries note single source; gap rows for `blue-japan` Blizzard and Swift.
4. Council audit, report to `assets/023-version-group-sources-report.md`, timing close, resolution, PR.

Notes: `bun install --frozen-lockfile` first. For a real build copy `.cache/sources` from this worktree (`t3-8f471bdf-f7eb65931a5c6924`). `scripts/trim-fixtures.ts` on that cache also rewrites `meta` and `spriteTree`; revert those.

Read first: ticket, spec 2.2, 12.2, appendix G; `scripts/history/resolve.ts`, `conflicts.ts`, `pokeapiRows.ts`.
