---
type: task
blocked_by: [141]
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/141-arceus-magnitudes-by-hand-or-new-source-report.md, ../assets/169-fill-arceus-effect-numbers-report.md]
---

# Fill Legends: Arceus effect numbers from the per-move pages

## Question

[Fill Arceus effect magnitudes and chances by hand, or approve a new source?](./141-arceus-magnitudes-by-hand-or-new-source.md) decided the sources. Build the fill, and add the status and stat name check to the ADR 0005 update, which mentions only the number check.

Serebii scope (user decision, 2026-12-23): the 153 approved Serebii pages may also veto other numbers and the status or stat an effect names. No other Serebii page is approved.

## Answer

Built. `legends-arceus` move effects carry numbers from Bulbapedia's per-move pages: 37 `statChanges`, 39 `ailments`, 7 `recoil`, 4 `heal`, 3 `drain`. The 153 approved Serebii pages can veto, and do so for Rest's heal, Head Smash's recoil and Draining Kiss's drain. ADR 0005 now includes the status and stat name check.

Excluded: Agile and Strong chances and shares, effect turns, and HP costs ([ticket 170](./170-arceus-style-effect-chances.md)). The 24 moves with no `@pkmn` entry take effect fields only.

Surfaced: those 24 moves get no power, accuracy, PP or `critRatio` overlay, so they ship snapshot values.

Council: round 4 approved, claude 8, gemini 9 (gpt skipped). Report: [decision report](../assets/169-fill-arceus-effect-numbers-report.md).

Timing: wall 49m, active 44m, user 0s, wait 3m, blocked 0s | setup 22m, implement 3m, audit 10m (3 rounds), fix 4m, handoff 6m | tools 171 (4 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 192k | cost $4.71 sonnet-5-6 + $0.03 haiku-5-5
