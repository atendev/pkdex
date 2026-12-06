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

Branch `t3/version-group-source-auto-mode-9` (pushed). Audit: no council round yet (0 of 5). Handed off at 138k context, before dispatching the council.

Done this thread:
- Milotic fixed: `base.ts` gives Gen 1 to 4 species their own ability objects at import (test `base.test.ts`).
- Device tests fixed. `exceptions/history-conflicts.json` has 183 entries, written by a script from probe output; probe has 0 history findings.
- `blue-japan` Blizzard and Swift gap rows added.
- Bide and Curse device citations checked against cached PokeAPI rows: both correct.
- `tests/history/compare.test.ts` added. Manifests committed. Typecheck clean, `bun test tests` 670 pass 0 fail, full offline build passes.

Left, in order:
1. Council audit.
2. Report `assets/023-version-group-sources-report.md`, timing close, resolution (delete this section), push, PR against `wayfinder/all-generations-master`.

Report choices: priority and egg groups compare at scarlet-violet only; null PokeAPI pp skipped; abilities from Gen 3, H from Gen 5, slot S skipped. Spec known entries not written because they no longer conflict (would be stale): PP of Recover, Soft-Boiled, Rest, Milk Drink, Slack Off, Roost; Mind Reader PP; Cryogonal stats. Many entry reasons say no third source was checked (accuracy, abilities, egg groups, Punishment). Reasons cannot cite spec section numbers (`tests/docs/regions.test.ts`).

Surface as ticket: `@pkmn` 0.10.15 lists Milotic's Gen 5 hidden ability without `unreleasedHidden`, and gives Koffing, Weezing (Gens 5 to 7) and the Tapus (Gen 7) none, against spec 2.1 rule 6.

Notes: `[skip ci]`, no co-author trailer. `.cache/sources` is in worktree `t3-25a3f88e-3806b9a37f947280`; `bun install --frozen-lockfile`. Probe: `bun run build --offline --only history`.

Read first: ticket, `assets/023-conflict-triage.md`, `scripts/history/compare.ts`.
