# 023: constants of the damage, catch and experience formulas (read 2026-12-27)

## Answer

Bulbapedia states the constants for the main games. Parts of Legends: Arceus, Legends: Z-A, Champions and the Gamecube games stay empty (see Gaps).

## Sources

| Source | Licence | Use here |
| --- | --- | --- |
| Bulbapedia, MediaWiki API | CC BY-NC-SA 2.5. Numbers only, none of its writing | the source for every row below |
| pret (pokered, pokecrystal, pokeemerald, pokeplatinum, pokeheartgold) | no licence; numbers only, after Bulbapedia; wins a contradiction ([ticket 016](../tickets/016-approved-no-licence-sources.md)) | holds Generation 1 to 4 code. Bulbapedia's Damage and Catch rate pages cite it for some steps. **Not compared here**; the build compares |
| `@pkmn/sim` 0.11.2 | MIT; code | a check read by hand, not a source (ticket 013) |

PKHeX, za-textport and PokeAPI were not searched for these constants.

Revision ids: Damage 4693660; Catch rate 4694755; Experience 4668254; Friendship 4675949; Affection 4556952; Critical hit 4614399; Terrain 4636196; Weather 4690762; Aurora Veil 4687016; Reflect 4693599; Light Screen 4693598; Same-type attack bonus 4360901; Exp. Share 4639783; Exp. Charm 4625571; Lucky Egg 4668525.

## Shape

Numbers and short condition codes, grouped by version group, as in ticket 013's `battle-rules.json` (damage, multipliers, catch) and `stat-rules.json`. Experience and friendship fit `battle-rules.json`, or a third file; the build ticket picks. The formulas are written out in the schema docs; pkdex ships no calculator. Size was not measured. It is expected to be small beside the other additions (a few hundred to a few thousand numbers).

## Damage (Damage page unless named)

| Constant | Values | Games |
| --- | --- | --- |
| Base formula | `((2L/5+2) x Power x A/D)/50 + 2`; Arceus `(100+A+15L) x Power / (D+50) / 5`; Z-A adds a final x0.7 | I on; LA; Z-A. Order of steps differs for I, II, III, IV, V on |
| Random factor | 217-255 /255; 85-100 /100 | I-II; III on, LA, Z-A |
| Same-type bonus | 1.5 (Adaptability 2; Terastal 1.5, 2, 2.25); 1.25 in LA | per game (also Same-type attack bonus page) |
| Critical damage | 2; 1.5 (Sniper 3 in IV, x1.5 extra after) | I-V; VI on, LA, Z-A |
| Spread target | 0.5; 0.75 (Battle Royal 0.5) | III; IV on |
| Burn | 0.5 | III on (I-II halve Attack, in the status rules) |
| Weather on moves | 1.5 / 0.5 rain and sun on Water and Fire; LA rain on Fire 0.75; Z-A rain Water 1.2, Fire 0.8 | II-IX; LA; Z-A |
| Screens | doubles Defense (I-II); 0.5 single, 2/3 double (III-IV); 0.5, and 2703/4096 double (V), 2732/4096 (VI on); Z-A 0.66 | Damage, Reflect, Light Screen, Aurora Veil pages. Aurora Veil from VII; does not stack |
| Terrain | own type x1.5 (VI-VII), x1.3 (VIII on), grounded only; Misty halves Dragon; Grassy halves Earthquake, Bulldoze, Magnitude | Terrain page |
| Weather on stats and HP | sandstorm: Rock Sp. Def x1.5 (IV on); snow: Ice Defense x1.5 (IX); sandstorm and hail damage 1/16 of maximum HP; XD Shadowy aura 1/16; LA Speed +33% (Grass in sun, Ice in snow), snow doubles the frostbite and drowsy-fail chance | Weather page. It gives 1/16 without saying which generations; the build checks Generation II |
| Gen II extras | type item 1.1, badge 1.125 | II |
| Gen V on `other` list | abilities, items and moves with multipliers, mostly in 4096ths | V on; a table on the Damage page |
| Z-A extras | stat boost 1.5, drop 0.67; alpha x2; Protect vs Plus Move 0.25; effectiveness table for bosses and Plus Moves; `other`: screens 0.66, resist Berry 0.5, Expert Belt 1.2, Life Orb 1.3; donut powers | Z-A |
| LA extras | stat stage 1.5 / 0.66; drowsy 1.33; fixated 1.5 offence, 1.33 defence; primed 1.5 | LA (ticket 013's status rules hold some; do not repeat) |

## Catch (Catch rate page)

| Constant | Values |
| --- | --- |
| Gen I | ball random ranges 255/200/150, ball factor 8/12, `d` divisor 255/200/150, status thresholds 12/25, shake status 5/10 |
| Gen II | status +10 sleep or freeze (the +5 is skipped by a bug); HGSS Apricorn balls change the rate itself |
| Gen III-IV | status 2 sleep or freeze, 1.5 others; shake `1048560 / sqrt(sqrt(16711680/a))`, four checks |
| Gen V | status 2.5 / 1.5; dark grass table; capture power 1.1/1.2/1.3; `b = 65536 x (a/1044480)^(1/4)`, three checks |
| Gen VI-VII | exponent 0.1875, four checks; O-Power 1.5/2/2.5; Roto Catch 2 |
| Gen VIII (SwSh, BDSP) | level bonus `max((30-level)/10, 1)`; badge and raid difficulty factors |
| Gen IX (SV) | level bonus `max((36-2L)/10, 1)` below 13; badge penalty 0.8^n; capture power 1.1/1.25/2; back strike |
| Let's Go | own formula: rate^(1/1.85), 1.25, throw 1.5/2/2.5, berry 1.5/2.25/4, early bonus 1.5, shake `65535 / a^(5/16)`, four checks |
| LA | `0.75 x rate`, outbreak +10, rank -5 to 0 times 30, status 2, back strike 1.75, Razz 1.3, ball table, two checks |
| Z-A | status 1.2 / 1.5, catch window 1.2 / 3, shiny 3, unaware 1.5, back strike 2, alpha 0.5, plush and donut factors, own shake rule |
| Ball multipliers | table of every ball with per-generation values and conditions; LA and Z-A balls in their own sections |
| Safari, Great Marsh | catch factor rules, bait and rock, stage range 0.25x-4x (III-IV) |
| Critical capture | Pokédex-count multipliers 0, 0.5, 1, 1.5, 2, 2.5; Catching Charm x2; divide by 6 (V on) |

The status bonus is ticket 013's `captureBonus`, which that ticket lists as `no-source` for VI to IX, Let's Go, Colosseum and XD. The page narrows that gap: its Generation VI section says every factor but the O-Power matches Generation V, its VII section says only that factor differs, as with VI, and its Sword/Shield and BDSP section says the VII factors are unchanged. So 2.5 and 1.5 carry through VI, VII and VIII. Scarlet/Violet is only called "mostly unchanged", so IX stays `no-source` unless the build finds a number.

## Experience (Experience page)

| Constant | Values |
| --- | --- |
| Flat formula | `b x L / 7` (I-IV, VI) |
| Scaled formula | `b x L / 5`, level ratio to the power 2.5 (V, VII on) |
| Trainer battle | 1.5 (I to VI; V has it inside the scaled formula; VII on drops it) |
| Lucky Egg | 1.5 |
| Traded | 1.5; 1.7 other language (IV on; 6963/4096 from V) |
| Past evolution level | 4915/4096 (VI on) |
| Affection / friendship | 4915/4096, with the threshold for each game |
| Point powers, Exp. Charm | 0.5, 0.66, 0.8, 1.2, 1.5, 2; Charm and Roto 1.5 |
| Share split | rules for I, II-V, VI on |
| Let's Go catch bonuses | new species 1.1, throws 1.1/1.5/2, first throw 1.5, synchronized 2, combo 1.1-3, size 1.5/4, technique 1.1 |

## Friendship gains (Friendship page)

| Games | State |
| --- | --- |
| Yellow, II to VIII, SV, Z-A | tables of each action's change, by friendship band |
| Let's Go | has its own section |
| Colosseum, XD | purification +70 only stated |
| Legends: Arceus | +1 per experience gain only; level-up, faint and herb amounts are marked unknown |
| Soothe Bell, Luxury Ball, met location | stated in General mechanics |

Affection points (Amie, Refresh) are a separate value; the Affection page gives level thresholds (1, 50, 100, 150, 255). The page's "Increasing affection" section gives some gains: Hotel Richissime +30 (XY), Malasadas +3, +5, +10 and +13 (VII), an ORAS contest +20. It is incomplete for Amie and Refresh actions, which its linked pages (not read) cover.

## Gaps

| Gap | Reason |
| --- | --- |
| Experience formula of LA and Z-A | the Experience page names neither; "VII onward" covers main games only (ticket 013 rule) |
| Experience formula of Let's Go | same rule; the page names its catch bonuses, the friendship boost (4915/4096 at 100 or more) and that they stack on the traded bonus, but not its base formula |
| Experience, catch and friendship in Champions | no statement found on the pages read |
| Damage formula in Champions | Damage page marks itself incomplete on whether Champions uses the V formula |
| Damage and catch formulas of Colosseum, XD, Let's Go (damage) | not named on the pages read |
| LA friendship amounts | Friendship page: incomplete |
| SV and Z-A friendship | Friendship page calls IX incomplete; the tables ship as stated |

## Not checked

- No number was compared with pret or `@pkmn/sim`.
- Ball table, Gen V `other` list and friendship tables were located, not transcribed or checked row by row.
- Terrain or weather effects in Z-A, LA and Champions beyond the rows above.
