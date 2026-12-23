---
type: grilling
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/131-hisuian-drop-material-items-report.md, ../assets/140-materials-price-research.md, ../assets/140-materials-effect-price-sprite-source-report.md]
---

# Which source may fill effect text, price and sprite for the 26 Hisuian drop materials?

## Question

[Add item files for the 26 Hisuian drop materials](./131-hisuian-drop-material-items.md) ships the 26 records with no effect text, price or sprite, and all 26 are on the sprite-gap list. None of the approved sources holds them. Is there an allowed source for them, or do they stay empty?

## Answer

Price has an allowed source and gets filled. Effect text and sprite have none and stay absent.

- **Price: Bulbapedia, through its API.** The user approved it on 2026-12-14 for numbers no higher tier supplies. Each of the 26 pages has one Legends: Arceus price row: 26 sell prices and 18 buy prices. The values and revision ids are in [the research](../assets/140-materials-price-research.md). They ship in the `legends-arceus` overlay only, as `price: { buy?, sell }`, with `buy` absent where the page says `N/A`. No schema change is needed. No higher tier holds these prices, so they ship as `community-compiled` with no higher-tier check, and `docs/limitations.md` must say so.
- **Guard.** Where a row has both prices, buy is 4 times sell (18 of 18). The build fails if a row breaks that. The ratio never fills a missing value.
- **Sootfoot Root** sells for 75. Bulbapedia's 100 is Beni's own offer, a separate mechanic, and goes in `docs/limitations.md`.
- **`apricorn`** reads the page "Apricorn (item)", not "Apricorn", which is about the older coloured fruits.
- **Effect text stays absent.** Bulbapedia and Serebii give only prose and the game's own descriptions, and ADR 0005 takes neither.
- **Sprite stays absent.** PokeAPI/sprites has no file for any of the 26, and no other image source is approved. The 26 sprite-gap entries stay.

Excluded: Serebii for price (its item pages are not approved build inputs, and the 2 of 26 sampled have empty price fields), a hand-curated price table, and pkdex writing its own effect sentences. Seed of Mastery's Legends: Z-A sell price (750) is left out. This ticket builds nothing; the price fill is a follow-up task. ([report](../assets/140-materials-effect-price-sprite-source-report.md))

Timing: wall 7m, active 6m, user 0s, wait 47s, blocked 0s | grill 2m, audit 3m (4 rounds), fix 49s | tools 58 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 161k | cost $2.19 opus-5-6 + $0.09 sonnet-5-5 + $0.02 haiku-5-5
