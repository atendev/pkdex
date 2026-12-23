---
type: task
blocked_by: []
claimed_by:
assets: [../assets/140-materials-effect-price-sprite-source-report.md]
---

# Ship the Legends: Arceus prices of the 26 Hisuian drop materials from Bulbapedia

## Question

[Which source may fill effect text, price and sprite for the 26 Hisuian drop materials?](./140-materials-effect-price-sprite-source.md) decided the source and the rules (18 buy and 26 sell prices, `legends-arceus` overlay only, a build guard that buy is 4 times sell). Build it.

## Answer

Shipped. The 26 drop materials have `price` in their `legends-arceus` history (26 sell, 18 buy), read from each item's Bulbapedia page (`community-compiled`, `scripts/history/bulbapediaPrices.ts`). The build fails if a buy price is not 4 times the sell price. No schema change, no price elsewhere, no effect text or sprite. Sootfoot Root sells for 75; `docs/limitations.md` records Beni's 100 and the missing higher-tier check. ([report](../assets/159-ship-hisuian-material-prices-report.md))

Timing: wall 27m, active 23m, user 33s, wait 3m, blocked 0s | research 14m, audit 9m (2 rounds), fix 3m | tools 98 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 191k | cost $1.82 sonnet-5-6 + $0.01 haiku-5-5
