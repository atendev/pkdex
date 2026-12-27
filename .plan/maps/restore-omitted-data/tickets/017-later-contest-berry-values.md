---
type: research
blocked_by: []
assets: [../assets/017-later-contest-berry-values.md, ../assets/017-later-contest-berry-values-report.md]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T22:19:42Z
---

# Later contest values and berry values by game

## Question

Which allowed source has contest values for Omega Ruby, Alpha Sapphire, Brilliant Diamond and Shining Pearl, and berry values for each game? Also look for text for the Conquest-only abilities.

## Done when

- [x] Each gap has a source with licence, shape and size, or a cited reason it cannot be had

## Answer

Decided in auto mode on 2026-12-27. Details, shapes and sizes: [findings](../assets/017-later-contest-berry-values.md). Choices and audit: [report](../assets/017-later-contest-berry-values-report.md).

| Gap | Source | Coverage and size |
| --- | --- | --- |
| Omega Ruby and Alpha Sapphire contest values and combos | Bulbapedia (CC BY-NC-SA 2.5 text; numbers and game text only) | 621 moves, 189 combo pairs; about 7 kB gzip |
| Brilliant Diamond and Shining Pearl contest values | Bulbapedia, `Super Contest Show` | 512 moves, effect and base Hype; 3 kB gzip |
| Berry values by game | Bulbapedia; `pokeemerald` and `pokeplatinum` as checks | Gen 3, Gen 4, Dream World, XY, ORAS, Gen 7, BDSP, Legends: Arceus harvests, Z-A flavours; about 3 kB gzip without the Hyper rows |
| Text for the 60 Conquest-only abilities | none | Cannot be had from the sources checked; goes to `docs/limitations.md` |

**Holes that stay empty.** Gen 5, 6 and 7 flavours and smoothness. Berry growth does not exist in Sword, Shield, Scarlet or Violet.

**Found along the way.** The shipped berry values are the Gen 4 and BDSP ones, so they are wrong for other games. The shipped `growthTime` of Kee and Maranga is a Gen 7 total, not hours per stage. The shipped `contest.type` is wrong for 98 moves in ORAS.

**Excluded.** Bulbapedia's own effect wording for BDSP contests and Conquest abilities. Text from Serebii. Assuming a game's values carry over to another.
