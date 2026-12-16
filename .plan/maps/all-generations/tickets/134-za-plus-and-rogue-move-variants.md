---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:25:33Z
assets: [../assets/126-za-move-cooldowns-report.md, ../assets/134-za-plus-and-rogue-move-variants-report.md]
---

# Add the Plus Move and Rogue Mega Evolution variants of Z-A moves

## Question

[Add Legends: Z-A move cooldown values](./126-za-move-cooldowns.md) read only the base move rows of Bulbapedia's Z-A list. Z-A also has Plus Move and Rogue Mega Evolution variants of moves. Read them from the same page, say whether each variant needs its own record or a field on the move, and fill what both Bulbapedia and the za-textport dump agree on.

## Answer

A variant is a field of the move, not a record. `Move.plusMove` and `Move.rogueMega` (`MoveVariant { power?, cooldown }`) are `@history` fields in the `legends-za` and `mega-dimension` overlays only, as two fields so a `no-source` marker can cover one variant without the other. A variant ships only where the page's power equals the za-textport dump's power for the same variant row (`ExtentionType` 1 Plus, 2 Rogue); otherwise it holds a marker, and a move with neither source has no key.

- Live read, revision 4682830: Rogue Mega Evolution ships 104 values and 7 markers (moves 40, 84, 86, 202, 341, 670, 710 have a dump row and no page row). Plus Move ships 87 values (moves with no power, cooldown only) and 253 markers: the page's power is 1.2 times the dump's variant row for every damaging move, and neither source states which is the game's.
- Code: `scripts/history/zaMoves.ts` (`extractZaMoves` keeps variant rows, `zaVariants`), `zaTextportSource.ts` (`plusPower`, `roguePower`, cache key `v2`), `zaTextport.ts`, `moveOverlays.ts`, `scripts/schema/moves.ts`, `src/records.ts`, `src/missing.ts`, `mechanicTable.ts`. The page `version` is 2. A row repeated word for word is kept once; a differing repeat fails the build.
- Docs: ADR 0005 update 2026-12-16 (ticket 134), limitations, maintaining, CHANGELOG, LICENSE-DATA, gaps rows, `docs/schema/*`, `api/pkdex.d.ts`, schema fingerprint.
- Duration, frames and range stay with ticket 135. Tests: `tests/history/zaMoves.test.ts` and `zaTextport.test.ts` extended; `bun test tests` 1632 pass before the last added test, `tsc` clean.

Surfaced: Decide the Plus Move power for the 253 damaging Z-A moves (`research`, no blockers). The unit of the cooldown stays open from ticket 126.

Council: round 1 approved, claude 8, gemini 8 (gpt skipped, Copilot credits 18). Two minor problems declined, two fixed. Report: [the report](../assets/134-za-plus-and-rogue-move-variants-report.md).

Timing: wall 21m, active 18m, user 0s, wait 1m, blocked 0s | implement 15m, audit 4m (1 round) | tools 88 (1 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $3.25 sonnet-5-5 + $0.01 haiku-5-5
