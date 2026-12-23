---
type: task
blocked_by: [141]
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/141-arceus-magnitudes-by-hand-or-new-source-report.md]
---

# Fill Legends: Arceus effect numbers from the per-move pages

## Question

[Fill Arceus effect magnitudes and chances by hand, or approve a new source?](./141-arceus-magnitudes-by-hand-or-new-source.md) decided the sources. Build the fill, and add the status and stat name check to the ADR 0005 update, which mentions only the number check.

Serebii scope (user decision, 2026-12-23): the 153 approved Serebii pages may also veto other numbers and the status or stat an effect names. No other Serebii page is approved.

## Handoff

Branch t3/fill-arceus-effect-numbers-2 (pushed), `wip:` commits on top of 0ff0cb4. Base for diff: `wayfinder/all-generations-master` (359bee1). No council round yet (next is round 1). Runner phase: audit.

Done: build, Serebii veto parser and cache entry, fixtures, golden, fill for the 24 moves with no `@pkmn` entry, veto status in the build report, docs (limitations, ADR 0005, CHANGELOG). typecheck clean, `bun test tests` 1677 pass, 0 fail. Real yields equal ticket 141's: statChanges 37, ailments 39, recoil 7, heal 4, drain 3; vetoed: Rest heal, Head Smash recoil, Draining Kiss drain.

Left: deslop, council-audit, decision report (assets/169-fill-arceus-effect-numbers-report.md), Timing, resolution, delete this section, push. No CI.

Decisions for the report (implementer): `may` now counts the whole description (Cross Poison says it in its first sentence); Struggle's "—" style value reads as Standard; moves with no `@pkmn` entry take effect fields only; ailment and stat targets are `user`; veto status goes through an `onArceusVeto` callback. Widened status moves: see ticket 141 decision 11.

Surface: the 24 moves with no `@pkmn` entry in `legends-arceus` get no power, accuracy, PP or critRatio overlay, so they ship snapshot values (task, unblocked).

Fixtures were regenerated from saved pages plus one Bulbapedia API read of the move list (same revision 4682828; only `may` added).

Read first: ticket 141 report, arceusNumbers.ts, moveOverlays.ts.
