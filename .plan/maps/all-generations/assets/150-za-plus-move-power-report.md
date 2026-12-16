# Ticket 150 decision report: Plus Move power of the 253 damaging Z-A moves

Research ticket, auto mode, no grilling subagent. The main thread read the sources itself. Audit: council two-seat (gpt skipped, Copilot credits 18).

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Which value is the Plus Move power? | page figure (dump x1.2); dump variant row; keep `no-source` | Dump variant row. The page figure is the dump power times Bulbapedia's stated 20% neutral damage bonus. Water Shuriken's dump row (75 = 15 x 5) shows the row is pre-multiplier and the page's 90 is 75 x 1.2 | main thread |
| 2 | Does the 1.2 ship? | as a field; as a docs rule | Docs limitation only. It is 1.3 for super effective hits and rests on Bulbapedia alone, with no higher-tier source | main thread |
| 3 | The 253 markers | keep; replace by values | Replace with dump power plus page cooldown; build check page = dump x1.2 for all 253; the gap row goes. The 7 Rogue markers stay | main thread |
| 4 | Higher-tier sources | PKHeX, pret, XD-Code | PKHeX code search finds Plus record legality only. pret and XD-Code are other games' decompilations by scope, and no search was run in them | main thread |

Evidence: Plus Move page rev 4663448; list page rev 4682830; dump `0eb14d7` `Raw/personal_waza_param_array.json`. Page Plus = dump variant x1.2 for 253 of 253; page base = dump base for 253 of 253; dump Plus row = base in 339 of 340; usable Plus rows 340 (253 with power, 87 without).

## Audit

Round 1: claude 6 DISAPPROVE, gemini 7 DISAPPROVE.
- Fixed (blocking, gemini): the build rule said x5 x1.2 for Water Shuriken, which double-counts because the dump row is already 75. Rule is now dump x1.2 for all 253, backed by a direct cross-source run.
- Fixed (blocking, claude): the file claimed no pret or PKHeX source without searching. PKHeX searched, result recorded.
- Fixed: the 253 and 87 counts checked against the dump; the dump-power choice labelled an inference.
Round 2: gemini APPROVE 9, claude 8 (one blocking, that no source states the meaning of the dump's Power, was rebutted: the ticket allows a rule, the rule is cited and fits 253 of 253; the seat dropped it).
- Fixed: sentence fragment. Declined: none.

Skipped gates: Jev audit (parent ran it), unslop, commit question, CI (billing block).

Surfaced: build ticket to ship `Move.plusMove` power for the 253.
