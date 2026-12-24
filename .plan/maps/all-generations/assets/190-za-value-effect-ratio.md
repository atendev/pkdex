# 190: what Z-A's `ValueEffectRatio` holds, and whether `hpCut` can be filled

Read 2026-12-23. Game table: za-textport at the pin (`0eb14d75`), `Raw/personal_waza_param_array.json`, with `Raw/waza_array.json` (`CanUseMove`) and `Raw/battle_setting.json`. Wiki pages: [190-za-move-pages.md](./190-za-move-pages.md).

## The column

Among the 340 usable moves, seven have a non-zero value. Base rows and their extension-1 rows agree.

| Move (id) | Value | Main-game fraction | Reading that fits |
|---|---|---|---|
| Super Fang (162) | 2 | halves the target's HP | divisor |
| Curse (174) | 2 | Ghost user pays 1/2; target loses 1/4 a turn | divisor, if it is the user's cost |
| Leech Seed (73) | 8 | 1/8 a turn | divisor |
| Spikes (191) | 8 | 1/8 with one layer | divisor |
| Infestation (611) | 8 | 1/8 a turn | divisor |
| Substitute (164) | 15 | user pays 1/4 | none |
| Shed Tail (880) | 20 | user pays 1/2 | none |

- No source found states the column's meaning or unit. A web search for the name and four pages of Smogon's [Z-A mechanics thread](https://www.smogon.com/forums/threads/legends-z-a-mechanics-research.3772579/) (page 2 timed out) do not mention it.
- The 2 and 8 rows look like divisors. Stealth Rock's divisors in `battle_setting.json` (`StealthRockDamageDemon`, 8 when neutral) show the game writes such fractions that way. A poster in that thread saw Super Fang deal 43 of 125 HP and read it as 70% of the usual damage (half of 125, times 0.7), which fits divisor 2. That file also has `DamagePerWildBattle: 70`.
- The other `...Ratio` fields in the same row (`HpRecoverRatio`, `DamageDrainRatio`, `DamageRecoverRatio`) are percentages. So the name does not settle the unit.
- For 15 and 20, a divisor gives 1/15 and 1/20, and a percentage gives 15% and 20%. The 2 and 8 rows rule out one shared percentage unit (Super Fang would take 2%). The numbers could also count something other than the cost, such as the doll's HP.
- Fire Spin, Whirlpool and Stealth Rock hold 0, so the column is not every move's damage fraction.

## Bulbapedia

- Substitute is the one page with a Z-A cost: "Summoning one costs only 1/8 of the user's maximum HP" ([Substitute (doll)](https://bulbapedia.bulbagarden.net/wiki/Substitute_(doll)); the [move page](https://bulbapedia.bulbagarden.net/wiki/Substitute_(move)) says the same). No reference sits beside the sentence. The move page's history has a Z-A section edit on 2026-02-16.
- 1/8 is 12.5%. It matches neither 15% nor 1/15.
- Shed Tail, Steel Beam, Curse, Self-Destruct and Explosion have no Z-A cost sentence. Their main-game text is not evidence about Z-A (ticket 170's rule for Arceus).
- Serebii's Z-A attack list says "a small amount of HP" for Substitute and "The user faints after using this move" for Self-Destruct and Explosion. It gives no fraction.

## Answer

Neither fills `hpCut` for Z-A or Mega Dimension. All five moves keep `no-source`, and nothing is built.

- `ValueEffectRatio`: the unit is unproven for the two costs. Shipping it would be a guess.
- Bulbapedia: one move of five, uncited, and its number agrees with neither plain reading of the game's own. It is `community-compiled` (ADR 0006), which is read for gaps and cross-checked against a higher tier. The higher tier cannot confirm it.

The Arceus `hpCut` values did ship from Bulbapedia (ticket 170). There, each page had a cost row and no game file held a number for the same move. Here the game file does hold one, and the page's figure fits neither plain reading of it.

An in-game measurement would settle Substitute and Shed Tail: the HP lost by a user whose maximum HP is large and known. It would also show which unit the column uses.
