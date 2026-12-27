# Ticket 134 decision report: Plus Move and Rogue Mega Evolution variants of Z-A moves

Auto mode, no grilling subagent (the ticket is a build task). Decisions were made by the implementer (main thread) and audited by the council. The thread picked up a `## Handoff` at `af0ac67` on a new branch, `t3/za-plus-rogue-move-variants-1`.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Own record or a field? | a `Move` record per variant (ID base+1000 / base+2000); a field on the move | A field, as `Move.styles` is for Legends: Arceus. No other source gives a variant its own ID, a Pokémon learns the base move, and a record would add a second ID to the presence, learnset and ID tables | implementer |
| 2 | One `variants` object or two fields? | `variants: { plus, rogue }`; `plusMove` and `rogueMega` | Two fields (`Move.plusMove`, `Move.rogueMega`, shape `MoveVariant { power?, cooldown }`), so a `no-source` marker covers one variant without the other | implementer |
| 3 | Where does it live? | snapshot and history; `legends-za` and `mega-dimension` history only | `@history`, `legends-za` and `mega-dimension` overlays only, like `cooldown` | implementer |
| 4 | When does a variant value ship? | all page rows; where page and dump agree; none | Only where the page's power equals the dump's power for the same variant row (`ExtentionType` 1 Plus, 2 Rogue; a dump power of 0 or 1 reads as no power). The cooldown rests on the page alone | implementer |
| 5 | Plus Move on the 253 damaging moves | apply a 1.2 multiplier; ship the page value; `no-source` | `no-source` marker and a gap row. The page's power is 1.2 times the dump's variant row for all 253 (the dump's variant row repeats the base power on 339 of 340), a pattern neither source states as a rule | implementer |
| 6 | Rogue rows the dump has and the page lacks | ship dump power only; `no-source` | `no-source` for moves 40, 84, 86, 202, 341, 670, 710. A move with neither source has no key | implementer |
| 7 | Repeated rows | fail; keep once; keep first | Keep once when identical (page repeats Rogue 304, dump repeats move 304 `ExtentionType` 2); fail when a repeat differs | implementer |
| 8 | Duration, frames, range | add now; leave | Left to ticket 135 | implementer |
| 9 | Cache keys | keep; bump | Bulbapedia page `version` 1 to 2, za-textport extract key `v2` | implementer |
| 10 | Variant row of an unusable move (move 72) | ship; ship nothing | Nothing. The dump lists no usable move, and the ADR says so | implementer |

Live read (scratch, not shipped): revision 4682830, 2026-12-16. Page: 340 Plus rows, 106 Rogue rows (105 distinct moves, 104 usable). Dump: 340 Plus rows, 111 usable Rogue rows. Shipped: Rogue 104 values and 7 markers; Plus 87 values (moves with no power, cooldown only) and 253 markers.

Checks: `tsc` clean; `bun test tests` 1632 pass, 0 fail (before the last test addition); `tests/history` 490 pass after it; `docs:check` passes all but the `dist` snippet typecheck (needs a compile).

Surfaced: a source or rule for Plus Move power on the 253 damaging moves; the unit of the cooldown stays open from ticket 126.

## Audit

Round 1 (two-seat auto: claude, gemini; gpt skipped, Copilot credits 18). Both APPROVE 8, no blocking problem, no problem raised by both.

- claude: APPROVE 8.
  - Fixed: the `Move.rogueMega` JSDoc said "a lower power or a longer wind-up than the base move", which the diff never sources. Removed; schema docs and API report regenerated.
  - Declined: `zaVariants` iterates dump move numbers, so a page variant row of an unusable move is not counted. It is intended and the ADR records it (move 72 ships nothing).
- gemini: APPROVE 8.
  - Declined: the limitations and gaps rows say the Plus Move "power" is `no-source` where the whole `plusMove` field holds the marker. The row's status column names the markers on `Move.plusMove` and `Move.rogueMega`, and power is the cause of the gap.
  - Fixed: no test covered `ZaTextport.move()` turning a variant power of 0 or 1 into `null`, or `moveNumbers()`. Test added in `tests/history/zaTextport.test.ts`.

Skipped gates: the Jev audit (parent ran it), unslop on this report (master's summary is the user-facing text), commit question (master merges), CI (account billing block).
