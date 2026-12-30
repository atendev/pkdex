---
type: task
blocked_by: [002-loading-and-limits, 013-move-battle-values]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T14:38:33Z
---

# Ship stat formulas and battle constants

## Question

`stat-rules.json` (`dex.statRules`), `battle-rules.json` (`dex.battleRules`), the constants of the damage, catch and experience formulas with pret compared first, `Move.plusMove` extras and `hpCut[].userType`.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md), [Formula constants](../../restore-omitted-data/tickets/023-formula-constants.md). Read their Answers. Do not reopen them.

## Tests

- The schema docs write out each formula with a worked example, and a test computes that example from the data.
- Plus Move bonus 1.2, or 1.3 when super effective.
- Pomeg lowers effort by 10 from Emerald on, except in XD.

## Done when

- [ ] Both files ship, gaps are listed, and no calculator code ships.
- [ ] Tests above, type check and `bun run docs:check` pass
