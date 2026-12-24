---
type: research
blocked_by: [189]
claimed_by:
---

# What do Z-A's `ValueEffectRatio` numbers mean?

## Question

[Should main-game moves carry `hpCut`?](./184-main-game-move-hp-cut.md) surfaced this. Can Z-A's `ValueEffectRatio` numbers (the game's table holds Substitute 15, Shed Tail 20) or Bulbapedia's move pages fill `hpCut` there?

## Resolution

Neither source fills `hpCut` for Legends: Z-A or Mega Dimension. The five moves keep `no-source` and nothing is built.

- `ValueEffectRatio` is non-zero on seven moves. The 2 (Super Fang, Curse) and 8 (Leech Seed, Spikes, Infestation) rows fit a divisor. Substitute's 15 and Shed Tail's 20 fit no main-game fraction, and no source found states the unit.
- Bulbapedia gives a Z-A cost for Substitute only: 1/8, with no reference. It matches neither 15% nor 1/15. No page gives a Z-A cost for Shed Tail, Steel Beam, Self-Destruct or Explosion.
- An in-game measurement would settle Substitute and Shed Tail.

Findings: [190-za-value-effect-ratio](../assets/190-za-value-effect-ratio.md), [wiki pages](../assets/190-za-move-pages.md). The gap row is updated. No schema, data or term changed.

Timing: wall 7m, active 7m, user 0s, wait 0s, blocked 0s | research 6m, audit 38s (1 round) | tools 55 (30 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 114k | cost $0.72 sonnet-5-6 + $0.05 haiku-5-5
