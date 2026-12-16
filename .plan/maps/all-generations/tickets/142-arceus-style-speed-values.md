---
type: task
blocked_by: [123]
claimed_by: wfm-all-generations-master-1797405382
assets: [../assets/123-arceus-style-values-report.md]
---

# Fill the Legends: Arceus style speed values

## Question

[Fill Legends: Arceus Agile and Strong style values](./123-arceus-style-values.md) ships power and accuracy for the Agile and Strong styles but no speed values. Serebii's Speed Value tables hold the Agile, Standard and Strong speed values and two target speeds. Read them, cross-check where another approved source allows, and decide the smallest field that holds them.

## Handoff

Branch `t3/fill-legends-arceus-style-speed`. Context passed 150k before the audit; no council round has run (round count 0). Scratchpad (may be cleared): `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-2d9b0cd1-312209900fbf1020/c27187aa-3629-4330-8c85-7cbe603f84a0/scratchpad` holds `mastery.html`, `action.txt`, `compare.ts`.

**Done (built, deslopped, tests pass 1591+, tsc clean, docs/fingerprint/api report regenerated):**
- Decision: `Move.styles.actionTime?: { user: { standard, agile, strong }, target?: { standard, agile } }`, beside `agile` and `strong`, `@source bulbapedia > serebii`, `legends-arceus` overlay only. Whole `styles` is `no-source` on any disagreement or missing Bulbapedia action-time row. A status move (Serebii 3-value table) ships no `target`; Bulbapedia must read 0,0.
- Sources: Serebii mastery Speed Value tables (177: 156 with target values, 21 without) and Bulbapedia `Action speed` page (API, new page id `action-speed`, rev 4614232, 177 rows). 177/177 match, 0 conflicts. No higher tier (PKHeX `MoveInfo8a` has none, ticket 132).
- Code: `scripts/history/arceusStyles.ts` (types, `readStyles` with `time`, `readActionTime`), `bulbapediaSource.ts` (`extractActionTimes`, page entry), `serebiiSource.ts` (`parseMasteryStyles` reads speed + power; `SerebiiStyleRow` now `{key, power?, speed?}`; cache key `styles v2`), `moveOverlays.ts`, `scripts/schema/moves.ts`, `src/records.ts`, tests, docs (ADR 0005 update 2026-12-16, limitations, CHANGELOG, LICENSE-DATA, maintaining), gaps row 87.
- Not run: the real full build (stale caches); counts "150 ship styles, 3 no-source" are derived from ticket 123 plus 177 matching rows.

**Left, in order:** 1) run `council-audit` (round 1) on the ticket question, Notes, Decisions and the diff against `wayfinder/all-generations-master`; fix to APPROVE, max 5 rounds. 2) Write the decision report to `.plan/maps/all-generations/assets/142-arceus-style-speed-values-report.md` (skip unslop). 3) Commit, push (no force), open PR against `wayfinder/all-generations-master` and link it. 4) Skip CI. 5) Run the Timing close, write `## Answer` (Decisions line, surfaced tickets), delete this Handoff section, commit, push, return DONE.

**Open council problems:** none yet. Read first: `scripts/history/arceusStyles.ts`, `tests/history/arceusStyles.test.ts`, the ADR 0005 update.
