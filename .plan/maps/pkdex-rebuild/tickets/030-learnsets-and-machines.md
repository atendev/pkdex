---
type: task
blocked_by: [029-core-entities, 041-moves-and-abilities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: [assets/030-learnsets-and-machines-report.md]
---

# Implement learnsets and machines

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 7, 13.3 (grouping), 19.2 G1. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the learn record model per version group (27 groups, PokeAPI methods, `machine` attribute from the `machines` table), owned and borrowed learnsets through `revertsTo`/`changesFrom` with marked borrowed copies, egg and event handling, the mega-row rule, the report-only @pkmn Gen 9 cross-check with its allowlist, and `machines.json`. Remove the old `E`/`R`/`D` decode bug along with the old learnset code.

Done: learnsets build per forme, the machine join and mega-row checks are errors in the validator, the cross-check reports, golden records include a TM learn and a mega. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Answer

Learnsets build per forme from PokeAPI rows across 27 version groups. A forme owns its rows or borrows through `revertsTo`/`changesFrom`, flattened to owning formes and shipped as marked copies (200 formes borrow, +2,055,067 minified bytes). `machines.json` holds `{versionGroup: {move: machineItem}}`. It has 28 groups: the 3 DLC groups `the-teal-mask`, `the-indigo-disk` and `mega-dimension` have TM rows but no PokeAPI learn rows, and `champions` and `legends-arceus` have learn rows but no machines. The spec does not require the sets to match. The machine join, two-machines, mega-row (full record match) and borrowed-copy checks are build errors. 15 battle-only formes keep their own rows through `exceptions/learnset-battle-only-rows.json` (key `forme:versionGroup`). The report-only @pkmn Gen 9 cross-check compared 810 formes with 54 allowlisted deltas and 0 new, and matches `9L1` to `reminder` (286). The old `E`/`R`/`D` decode and the supplement learnset merge are gone. 314 tests pass and `tsc` is clean. Merge note: ticket 044 fixes the stale-exception loading in `build.ts`. Report: [030-learnsets-and-machines-report.md](../assets/030-learnsets-and-machines-report.md).

Timing: wall 19m, active 18m, user 0s, wait 0s, blocked 0s | setup 30s, implement 15m, audit 2m (2 rounds) | tools 130 (8 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 169k | cost $4.86 sonnet-5-5 + $0.02 haiku-5-5
