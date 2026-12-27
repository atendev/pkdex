# Ticket 126 decision report: Legends: Z-A move cooldown values

Auto mode, no grilling subagent (the ticket is a build task). Decisions were made by the main thread (implementer) and audited by the council.

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | What is the smallest field? | cooldown only; cooldown, duration, frames and range; a nested `za` object | `Move.cooldown?: number`, a `@history` field with no snapshot value. The ticket asks for the smallest field, and cooldown is the one value Z-A moves have in place of PP | implementer |
| 2 | Which unit does the field state? | seconds; frames; none | None. The page states no unit, so the field carries the page's number and the docs say the unit is unknown (a gaps row) | implementer |
| 3 | How do the Plus Move and Rogue Mega Evolution variants appear? | own overlay rows; folded into the base move; not shipped | Not shipped. Only base rows (move number under 1000) are read. A follow-up task is surfaced | implementer |
| 4 | How is Bulbapedia (community-compiled) cross-checked? | ship all; ship where power agrees with the za-textport dump; ship none | A cooldown ships only where the page power equals the dump's power for the same move number (the dump reads power 0 or 1 as null). The cooldown itself has no higher-tier check and the docs say so | implementer |
| 5 | What do moves with no cooldown ship? | omit the key; `no-source` marker | A `no-source` marker, in `legends-za` and `mega-dimension` overlays only (the gap rule) | implementer |
| 6 | Which source tag? | new tag; `@source bulbapedia` | `@source bulbapedia`, added as a source tag in the schema docs generator | implementer |
| 7 | `tables/side-game-fields.json` | hand-edit; regenerate from a fixture build; leave | Left as is. The file comes from a real build's `version-groups.json` and missing counts, and a fixture build gives different counts. The release build regenerates it | implementer |

Live check (scratch, not shipped): revision 4682830, 340 base rows, dump 340 moves, all move numbers match, 0 power conflicts.

Checks: `tsc` clean; tests pass in client 133, docs 17, build and schema 369, history 386, gate 91, ids 57, pipeline 168, presence 107, release (98, 1 skip), transform 87. `bun run docs:check` passes everything except the snippet typecheck, which needs `dist` from a compile (not built here).

Surfaced: Plus Move and Rogue Mega Evolution variants of Z-A moves; Z-A duration, frame and range columns.

## Audit

Round 1 (two-seat auto: claude, gemini; gpt skipped, Copilot credits 18).

- claude: APPROVE 8. Four minor problems.
  - Comment says a dump power of 0 or 1 reads as a dash, but `zaCooldowns` does no normalisation. Declined: `scripts/history/zaTextport.ts:109` normalises (`row.power <= 1 ? null : row.power`), so the comment is right.
  - No evidence the dump has no cooldown column. Declined: the dump's move table has no cooldown field (`scripts/history/zaTextport.ts`), and the docs disclose the single-source value.
  - The gaps row was out of the diff. Declined: `.plan/maps/all-generations/assets/gaps.md` carries the row (line 86).
  - Test fixture has no `| ` prefix on type and category cells. Declined: the live check covers the page layout.
- gemini: APPROVE 8. Two minor problems, both declined.
  - `buildMoveHistory` drops `powerConflicts`, so a future power disagreement falls back to `no-source` with no build report. Declined: a power disagreement ships no value, which is the safe direction, and the build check for source reading conflicts is already a surfaced ticket from 121 (the same gap for the Serebii and Bulbapedia effects).
  - `extractZaMoves` scans every `{{m|` row of the page. Declined: a stray row fails the extractor loudly on a cell-count error, so nothing wrong ships, and the live read of revision 4682830 has 340 clean rows.
- Gate: both seats APPROVE with score 8 and no blocking problem. Verdict APPROVE, round 1, claude 8 | gemini 8 | gpt skipped. Minor problems declined: 6.
