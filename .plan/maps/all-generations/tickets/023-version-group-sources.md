---
type: task
blocked_by: [013-assemble-the-spec, 015-upgrade-pkmn-packages]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the version group source layer

## Question

Load history sources and resolve a value per version group, with nothing shipped yet: `Dex.forGen`, the PokeAPI version-group difference against the reference group, the `@pkmn/mods` and `@pkmn/sim` mods, and upstream `gen9legends` fetched at a pinned commit into the source cache and manifest, parsed as data. Add `exceptions/history-conflicts.json` with the new key form and the known entries, the simulator-devices table, the conflict checks, the ban on patch-state mod citations and the granularity record. The `gen9legends` learnsets are parsed for presence only and never resolve a value or ship ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Read [spec.md](../spec.md) section 2, 3 and 12.2.

This ticket was split after four handoffs. A draft with most of the code is on branch `t3/version-group-source-auto-mode-5` at `741cf66`, and its `## Handoff

Branch `t3/version-group-source-auto-mode-6` (pushed): draft `741cf66` plus a merge of `wayfinder/all-generations-master`, then this wip commit. No council round yet (0 of 5).

Done this thread: all 157 conflicts triaged into comparison bugs and real differences, in [023-conflict-triage.md](../assets/023-conflict-triage.md). No code changed yet. Typecheck and full suite not run since the merge.

Left, in order:
1. Fix bugs 1 to 5 and 7 from the triage; settle 6 (check the Milotic Gen 5 oddity first).
2. Return granularity from the `history` step; consider resolving species `eggGroups` per group.
3. Re-run the probe, write `exceptions/history-conflicts.json` (keys `<kind>:<id>:<fieldPath>:<vg>`, `reason`, `added`; no patch-state mod names; spec 2.2, appendix G 86, 87).
4. Gap rows in `assets/gaps.md` for `blue-japan` Blizzard and Swift.
5. Tests for `compare.ts`; typecheck, `bun test tests` (fixture build runs the history step), full offline build.
6. Verify Bide and Curse device citations. Category and target are ticket 042, not here.
7. Council audit, report `assets/023-version-group-sources-report.md`, timing close, resolution (delete this section), push, PR against `wayfinder/all-generations-master`.

Choices for the report: priority and egg groups compare at scarlet-violet only; PokeAPI null pp is skipped; H abilities from Gen 5, abilities from Gen 3, slot S skipped.

Notes: `[skip ci]` in every commit, no co-author trailer. In a new worktree copy `.cache/sources` from `.t3/worktrees/pkdex/t3-6a5911d2-afbdd1f364c7b15b` and run `bun install --frozen-lockfile`.

Read first: ticket, triage file, `scripts/history/compare.ts`.
