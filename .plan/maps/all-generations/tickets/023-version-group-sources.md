---
type: task
blocked_by: [013-assemble-the-spec, 015-upgrade-pkmn-packages]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/023-version-group-sources-report.md, assets/023-audit-ledger.md, assets/023-conflict-triage.md]
---

# Build the version group source layer

## Question

Load history sources and resolve a value per version group, with nothing shipped yet: `Dex.forGen`, the PokeAPI version-group difference against the reference group, the `@pkmn/mods` and `@pkmn/sim` mods, and upstream `gen9legends` fetched at a pinned commit into the source cache and manifest, parsed as data. Add `exceptions/history-conflicts.json` with the new key form and the known entries, the simulator-devices table, the conflict checks, the ban on patch-state mod citations and the granularity record. The `gen9legends` learnsets are parsed for presence only and never resolve a value or ship ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Read [spec.md](../spec.md) section 2, 3 and 12.2.

This ticket was split after four handoffs. A draft with most of the code is on branch `t3/version-group-source-auto-mode-5` at `741cf66`, and its `## Handoff` section describes the state. What is left here: sort the 157 history conflicts into comparison bugs and real differences, fix the bugs, write `exceptions/history-conflicts.json` for the real ones, fix the unused `unknown-type-chart` device row, add the `blue-japan` Blizzard and Swift gap rows, test `compare.ts`, and get the full build and tests passing. Comparing move category and target moved to [Compare move category and target by version group](./042-compare-category-and-target.md).

## Answer

The source layer is built in `scripts/history/` and runs as the `history` build step; nothing from it ships yet. It loads `Dex.forGen`, the PokeAPI version-group difference against the reference group, the `@pkmn/mods` and `@pkmn/sim` mods, and upstream `gen9legends` at commit `3d2b7c4d` (source cache and manifest, parsed as data, learnsets for presence only), and resolves a value per version group with a `kind.field` granularity record.

Disagreements fail the build unless `exceptions/history-conflicts.json` excuses them, and a stale entry fails too. `tables/simulator-devices.json` is closed in the same way. Patch-state mods may not be cited. `blue-japan` Blizzard and Swift take the Gen 1 base and are gap rows.

Excluded: comparing move category and target (ticket 042); spec known entries that no longer conflict. Priority and egg groups compare at scarlet-violet only. Three doubts stay open and are listed in the [decision report](../assets/023-version-group-sources-report.md): the unmarked or missing unreleased hidden abilities, the entries whose winner a check contradicts, and Luster Purge power in Gens 5 to 7.

Audit: APPROVE in round 4 of 5 (claude 9, gemini 9, gpt 9).

Timing: wall 1h44m, active 58m, user 0s, wait 2m, blocked 0s | setup 3m, implement 30m, audit 20m (4 rounds), fix 4m, handoff 2m | tools 425 (17 subagent) | limits 0, compactions 0, handoffs 9 | ctx peak 157k | cost $14.42 sonnet-5-5 + $0.05 haiku-5-5
