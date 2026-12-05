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

Branch `t3/version-group-source-auto-mode`; the `wip:` commit before this one holds the code. No council round yet (0 of 5). Typecheck passes, `tests/history` 15 pass, full suite passed before the last type declarations.

Done, unwired, in `scripts/history/`: `groups.ts`, `pokeapiDifference.ts`, `resolve.ts`, `granularity.ts`, `conflicts.ts` (key parse, patch-state ban, stale fails), `mods.ts` (`@pkmn/mods` only), `showdownSource.ts` (pinned fetch, parsed all 4 real files), `showdownData.ts`. Added `ExceptionSet.entries()`.

Left, in order:
1. `@pkmn/sim` mods `gen8bdsp`, `gen8legends` in `mods.ts`.
2. `Dex.forGen` base loader.
3. `gen9legends` reader: presence from formats-data and learnsets (learnsets never resolve or ship), pokedex mega stats; `mega-dimension` reads it too.
4. PokeAPI queries: movechange, move values, stat/type/ability past, typeefficacy past, version group order. Add to sources, fixtures (`fixtureSources.ts`, trim-fixtures).
5. Showdown seed, source manifest entry with file hashes, Champions date and live-game note.
6. Simulator-devices closed table and check (spec 2.2).
7. History build step: conflict comparisons at reference groups and mod vs difference; `exceptions/history-conflicts.json` from real output (spec 2.2 list); `gen1jpn` entries note single source; gap rows for `blue-japan`.
8. Council audit, report to `assets/023-version-group-sources-report.md`, timing close, resolution.

Notes: `bun install --frozen-lockfile` first in a new worktree. The global gate also reports stale exceptions as `report`.

Read first: ticket, spec 2, 3, 12.1, 12.2, appendix A G; research 002 sections 4 to 6; `scripts/pipeline/steps.ts`, `sources.ts`, `manifest.ts`.
