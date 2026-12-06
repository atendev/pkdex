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

Branch `t3/version-group-source-auto-mode-12` (pushed), code at `5c8bf92`, master merged in. Audit: round 3 of 5 used. Last verdicts: claude DISAPPROVE 6 (r3), gemini APPROVE 8 (r3), gpt APPROVE 9 (r1, stale). Handed off at 146k context, between rounds.

Done: implementation, rounds 1 to 3, reason evidence for 170 entries. On `cbc2872`: typecheck clean, offline build passes, 672 pass 1 skip 0 fail, history probe 0 findings. On `5c8bf92`: history and docs tests 46 pass, offline build passes.

Left, in order:
1. Triage ledger rows L16 to L19. L16: cite pokefirered for the Gen 3 entry; check what supports the other four groups. L19: drop Bulbapedia from the two egg group reasons. L18 is raised by both seats.
2. Round 4: claude, then gpt confirms (gemini too if a fix made its approval stale; two rounds remain). Brief file pattern: `.cache/audit/r3-common.md`.
3. Full tests, report `assets/023-version-group-sources-report.md`, timing close, resolution (delete this section), push, PR against `wayfinder/all-generations-master`.

Report choices: priority and egg groups compare at scarlet-violet only; null PokeAPI pp skipped; abilities from Gen 3, H from Gen 5, slot S skipped. Spec known entries not written because they no longer conflict (ledger L3). Reasons cannot cite spec section numbers (`tests/docs/regions.test.ts`).

Surface as tickets: (a) `@pkmn` 0.10.15 lists Milotic's Gen 5 hidden ability without `unreleasedHidden` and gives Koffing, Weezing (Gens 5 to 7) and the Tapus (Gen 7) none, against spec 2.1 rule 6. (b) Checks contradict the `@pkmn` winner for Nature Power accuracy in FireRed/LeafGreen (pokefirered 0, pokeemerald 95) and Toedscool egg groups (Bulbapedia: Grass).

Notes: `[skip ci]`, no co-author trailer. This worktree (`t3-7754b773-f8e56d66f0b94c5f`) holds `.cache/sources`, `node_modules`, `.cache/audit`.

Read first: ticket, `assets/023-audit-ledger.md`.
