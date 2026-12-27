---
type: task
blocked_by: [123]
claimed_by:
assets: [../assets/123-arceus-style-values-report.md, ../assets/142-arceus-style-speed-values-report.md]
---

# Fill the Legends: Arceus style speed values

## Question

[Fill Legends: Arceus Agile and Strong style values](./123-arceus-style-values.md) ships power and accuracy for the Agile and Strong styles but no speed values. Serebii's Speed Value tables hold the Agile, Standard and Strong speed values and two target speeds. Read them, cross-check where another approved source allows, and decide the smallest field that holds them.

## Answer

`Move.styles.actionTime: { user: { standard, agile, strong }, target?: { standard, agile } }` ships in the `legends-arceus` overlay beside `agile` and `strong` (`@source bulbapedia > serebii`). It is required inside `styles`. `target.standard` is also the Strong style's value. Serebii's Speed Value tables (177) and Bulbapedia's `Action speed` page (rev 4614232, 177 rows) agree on all 177 moves. A disagreement or a missing Bulbapedia row makes the move's whole `styles` `no-source`. The 21 moves whose Serebii table lists no target values read 0 and 0 on Bulbapedia and ship no `target`; that rule follows the table shape, not the move category. The 17 moves that shipped no `styles` now ship the action time alone, so 150 of 153 ship `styles` and 3 stay `no-source` (counts derived from ticket 123, the real build not rerun). No higher tier holds the numbers (ticket 132).

- Council: round 2 APPROVE, claude 8, gemini 9, gpt skipped (Copilot credits 18). Report: [assets/142-arceus-style-speed-values-report.md](../assets/142-arceus-style-speed-values-report.md). PR: https://github.com/atendev/pkdex/pull/108.
- Docs: ADR 0005 update 2026-12-16, `docs/limitations.md`, `CHANGELOG.md`, `LICENSE-DATA`, `docs/maintaining.md`, `docs/schema/move.md`, `api/pkdex.d.ts`, gaps row 87.

Surfaced: none.

Timing: wall 26m, active 24m, user 0s, wait 2m, blocked 0s | implement 15m, audit 8m (1 round), fix 1m, gate 30s | tools 94 (3 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 158k | cost $3.51 sonnet-5-5 + $0.02 haiku-5-5
