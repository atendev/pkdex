---
type: task
blocked_by: [167]
claimed_by:
---

# Build the Colosseum absence of the 17 Shadow moves

## Question

[Decide whether the 17 Shadow moves leave Colosseum's roster](./167-shadow-moves-colosseum-roster.md) surfaced this. Build the rules for the build in its Answer, with the files its Surfaced section names.

## Answer

**Built as [ticket 167](./167-shadow-moves-colosseum-roster.md) set out.** The 17 Shadow moves other than Shadow Rush read `absent` in Colosseum, and XD keeps all 18. The build reads each game's set from Pokemon-XD-Code's move list and fails if Bulbapedia's Shadow move page differs. The Shadow type stays present in both games.

Audit APPROVE at round 3 ([report](../assets/181-build-colosseum-shadow-move-absence-report.md)). The full offline build did not finish, so CI is its first full run. Nothing new surfaced.

Timing: wall 4h58m, active 1h01m, user 0s, wait 0s, blocked 0s | setup 1h00m, audit 1m (1 round) | tools 94 (10 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 205k | cost $2.70 sonnet-5-6 + $0.01 haiku-5-5
