---
type: task
blocked_by: []
claimed_by:
assets: [../assets/150-za-plus-move-power-report.md, ../assets/152-ship-plus-move-power-report.md]
---

# Ship `Move.plusMove` power for the 253 damaging Z-A moves

## Question

[Decide the Plus Move power for the 253 damaging Z-A moves](./150-za-plus-move-power.md) settled that the Plus Move power is the za-textport dump's variant-row power, and that Bulbapedia's figure is that power times a 20% bonus. Ship the dump's value for the 253 moves that now carry a `no-source` marker, update the tests and docs, and remove the 253 gap rows. The 7 Rogue markers stay.

## Answer

`Move.plusMove` now ships `{ power, cooldown }` for all 340 Plus Move rows in the `legends-za` and `mega-dimension` history: the 253 damaging moves carry the dump's variant-row power and the page's cooldown. `zaVariants` holds a Plus Move row as agreeing where the page's power times 10 equals the dump's times 12 (integer maths), and a Rogue row where the two are equal. A mismatch keeps a `no-source` marker. The 7 Rogue markers stay. The 1.2 and 1.3 multipliers are a docs limitation, not data.

- Code: `scripts/history/zaMoves.ts`. Tests: `tests/history/zaMoves.test.ts` (Water Shuriken 90 vs 75, a conflict, a power-free move). Docs: `src/records.ts` JSDoc (the generated `docs/schema/move.md` and `api/pkdex.d.ts` regenerated), `docs/limitations.md`, ADR 0005, CHANGELOG, `gaps.md` (253 part of the row removed).
- Not run: a live check of the 253 against Bulbapedia and the dump, which are unreachable from the worktree. Ticket 150 ran it: 253 of 253.
- Report: [152-ship-plus-move-power-report.md](../assets/152-ship-plus-move-power-report.md).

Timing: wall 10m, active 9m, user 0s, wait 1m, blocked 0s | setup 1m, audit 8m (2 rounds), fix 47s | tools 45 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 122k | cost $1.41 sonnet-5-5 + $0.01 haiku-5-5
