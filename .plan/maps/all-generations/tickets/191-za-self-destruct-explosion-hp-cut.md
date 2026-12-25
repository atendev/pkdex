---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/191-za-self-destruct-explosion-hp-cut.md, ../assets/191-za-self-destruct-explosion-hp-cut-report.md]
---

# Should Z-A's Self-Destruct and Explosion carry `hpCut` 1/1?

## Question

[What do Z-A's `ValueEffectRatio` numbers mean?](./190-za-value-effect-ratio.md) surfaced this. Serebii's Z-A list says the user faints, but the build reads no effect text and no flag was found in the game table. Should the two moves carry `hpCut` 1/1 there, or stay `no-source`?

## Answer

No. Both moves keep `no-source` in `legends-za` and `mega-dimension`, and nothing is built. Decided in auto mode; the user confirmed it on 2026-12-24.

1/1 is likely, but no approved source states it for Z-A:

- Serebii's Z-A attack list says the user faints. The page is not on ADR 0005's list, and only the user adds a source.
- The game dump does hold a mark: `EffectSequence` 7 is on these two moves alone, with no stated meaning. It sits in the legacy move table, which ADR 0004 treats as an earlier game's and which is wrong for Z-A on Volt Tackle's recoil.
- Bulbapedia says Explosion can knock its user out in Z-A, with no amount, and has no Z-A statement for Self-Destruct.
- The main-game value is no evidence. In Legends: Arceus, Self-Destruct costs 80% of max HP.

The user can fill the value with four manual-fill entries after using each move once in the game. The entries are in the [evidence file](../assets/191-za-self-destruct-explosion-hp-cut.md), and the gap row points there. No schema, data or term changed.

Update 2026-12-25: the user confirmed both moves cost all of the user's HP, and the four entries are now in `tables/manual-fill.json`.

Council: approved in round 3, one Claude seat on haiku, score 8. Report: [decision report](../assets/191-za-self-destruct-explosion-hp-cut-report.md).

Timing: wall 4m, active 4m, user 0s, wait 0s, blocked 0s | grill 2m, audit 1m (3 rounds) | tools 46 (10 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 144k | cost $1.82 opus-5-6 + $0.02 haiku-5-5 + $0.09 sonnet-5-5
