---
type: task
blocked_by: [136]
claimed_by:
assets: [../assets/137-shadow-end-recoil-fraction-report.md, ../assets/144-shadow-rush-hp-cut-research.md, ../assets/144-shadow-rush-hp-cut-report.md]
---

# Fill Colosseum Shadow Rush's self HP cut from its Bulbapedia page

## Question

[Settle Shadow End's recoil fraction from XD's effect 48 text](./137-shadow-end-recoil-fraction.md) found that Colosseum's Shadow Rush also costs its user HP. Once [Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal](./136-shadow-half-sky-shed-schema-fields.md) adds the HP-cut field, read Shadow Rush's cost from its Bulbapedia page, cross-check it against PokeAPI's effect text, fill the field, and cover it with tests.

## Answer

Colosseum Shadow Rush's cost to its user is **1/16 of the user's maximum HP**, and it **cannot be filled into `hpCut`**: the cost is read and documented, not shipped.

**Why.** `ShadowMove` is one record for both games with no `history` (spec 9.2, tickets 005, 016, 012; strict `ShadowMoveSchema`). Its top level is XD's: power 55, and Bulbapedia says XD's Rush has no cost. A cost in `hpCut` would be wrong for XD. `exceptions/history-conflicts.json` already records the same problem for Colosseum's power 90.

**Sources.** Bulbapedia's Shadow Rush page (revision 4629696): 1/16 of maximum HP, rounded down, random one more or less, Colosseum only. Smogon's Colosseum and XD guide: 1/16 of maximum health. Both are `community-compiled`. The fraction is documented only; no test pins it. The test pins that the page's Colosseum row names a cost (`recoil: true`, power 90) and that the record carries no `hpCut`, `recoil` or `drain`.

**Cross-check.** None possible. PokeAPI's Rush text names Hyper Mode (a Colosseum mechanic) beside XD's power 55, gives no cost, and has no `past_values`.

**Done here.** `docs/limitations.md` Colosseum bullet rewritten; test in `tests/build/shadow.test.ts`; evidence in [the research asset](../assets/144-shadow-rush-hp-cut-research.md); decisions in [the report](../assets/144-shadow-rush-hp-cut-report.md).

**Excluded.** Putting the cost into `hpCut` or `recoil` on the shared record. A `history-conflicts.json` entry for the cost, because nothing compares it.

Surfaced: Decide whether Shadow moves carry a Colosseum history (Rush power 90 and the 1/16 max-HP cost).

Timing: wall 8m, active 6m, user 0s, wait 1m, blocked 0s | implement 2m, audit 4m (2 rounds) | tools 54 (1 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 158k | cost $2.13 sonnet-5-5 + $0.01 haiku-5-5
