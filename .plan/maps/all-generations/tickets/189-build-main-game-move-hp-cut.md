---
type: task
blocked_by: [184]
claimed_by:
assets: [../assets/189-build-main-game-hp-cut-report.md]
---

# Build `hpCut` on main-game moves

## Question

[Should main-game moves carry `hpCut`?](./184-main-game-move-hp-cut.md) surfaced this. Build what its Answer says.

## Answer

Built as [Should main-game moves carry `hpCut`?](./184-main-game-move-hp-cut.md) decided. `hpCutOf` in `scripts/build/moves.ts` reads `@pkmn`'s effect text and `selfdestruct` flag for every group, and 16 moves carry `hpCut`. A real build shows 339 `no-source` each in `legends-za` and `mega-dimension`, 173 in `legends-arceus` beside Self-Destruct's 4/5, and `none-in-this-game` on Struggle in the 11 groups of Generations 1 to 3. Struggle, Steel Beam and Chloroblast dropped the repeat from their Arceus history.

Council: approved in round 2, one Claude seat on haiku, score 8. Report: [decision report](../assets/189-build-main-game-hp-cut-report.md).

Timing: wall 19m, active 19m, user 0s, wait 0s, blocked 0s | implement 17m, audit 1m (1 round) | tools 59 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 167k | cost $1.48 sonnet-5-6 + $0.02 haiku-5-5
