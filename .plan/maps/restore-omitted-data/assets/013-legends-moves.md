# 013: Legends move data on Bulbapedia

Source: Bulbapedia MediaWiki API, fetched 2026-12-27. Z-A move list and timings: za-textport extract 671b8e96a01f7731 (commit 0eb14d7). Counts come from scripts with keyword matching.

## A. Legends: Z-A (340 moves, all 340 pages found)

- `LegendsZAMove` box: 310. No box: 30. `gameabbrev9|ZA` text: 339. Pages with neither: 0.
- No box: Skull Bash, Acid Spray, Circle Throw, Double Hit, Low Sweep, Ominous Wind, Scald, Storm Throw, Dual Chop, Frost Breath, Relic Song, Aura Wheel, Psychic Fangs, Scale Shot, Shadow Bone, Steel Beam, Armor Cannon, Barb Barrage, Bitter Blade, Chilling Water, Dual Wingbeat, Glaive Rush, Mortal Spin, Order Up, Salt Cure, Scorching Sands, Shed Tail, Stone Axe, Trailblaze, Triple Axel.

| Box parameter | Moves filled |
| --- | --- |
| type, damagecategory, cooldown | 310 |
| charge-time / -plus | 309 / 18 |
| power / -plus | 226 / 2 |
| effect (free text) | 103 |
| param + param-val | 71 (Chance 54, Heal 10, Recoil 7) |
| effect-duration / -plus | 50 / 34 |
| param2 | 19 (Duration 17, Recoil 2) |
| param2-val-plus, cooldown-plus, accuracy | 17, 6, 5 |

No box parameter for ailment, stat, stages or hit count.

| Fact wanted | How many of 340 | Notes |
| --- | --- | --- |
| Ailment + chance | 37 | 53 effect texts name an ailment (incl. slow, drowsy, flinch); 16 give no `Chance` param. Values of all `Chance` params: 10% x31, 30% x17, 20% x4, 50% x2 |
| Stat change | about 27 name a stat in effect text (17 with a chance) | Free text, not a code. Includes some critical-ratio lines. No move text says stages or "sharply"; size comes from the battle page (one stage) |
| Effect duration (s) | 67 | effect-duration, or param2 = Duration |
| Multihit | 0 as a number | ZA description text of 7 moves hints at repeats (keyword match, unchecked): Comet Punch, Bonemerang, Torment, Bullet Punch, Hyperspace Fury, Double Iron Bash, Rage Fist |
| HP cost | recoil on 9 (param Recoil 7, param2 Recoil 2) | Substitute prose: 1/8 of max HP. Steel Beam and Shed Tail have no box and no number seen |

Box against extract:
- Duration = timings.duration: 62 match, 5 differ. Power-Up Punch 20 vs 4.5; Meteor Beam 15 vs 0; Plasma Fists 15 vs 0; Rage Fist 8 vs 0; Spicy Extract 15 vs 30.
- Plus duration minus base timings.duration: +3 in 50, +5 in 1.
- Extract has 96 moves with duration > 0; the box gives a duration for fewer (67).
- cooldown = recast: 309 match, 1 differs. charge-time = windUp: 309 of 309.

One-hit KO moves in the extract: Fissure (rev 4680656) and Sheer Cold (rev 4681385). Guillotine and Horn Drill are not in it.
- Fissure box: power 250 (300 plus), cooldown 20, charge 100 (90 plus). No Z-A prose on KO behaviour seen.
- Sheer Cold box: power 150 (180 plus), same timings. Page says it does not KO instantly in Z-A, deals normal damage and always freezes.

### Battle rules: `Pokémon battle (Legends: Z-A)`, rev 4596391
| Topic | Page says |
| --- | --- |
| Stat change | Limited to one stage, timed in seconds. Size (multiplier) not found |
| Accuracy | No accuracy or evasion |
| PP | Replaced by cooldown; final value 3 to 60 s |
| Speed | final = max(3, base - 3*max(0, floor(Speed*Modifier) - 25)/100) x Drowsy. Modifier is donut Speed Power. No effect on casting time. Agility/String Shot change movement speed only, not cooldown |
| Drowsy | Cooldown takes twice as long |
| Abilities | Not explicitly in the game; some Pokémon have passives based on their core-series Ability |
| Held items | Present, Berries included (intro text) |
| Critical hits | No general rule found |

## B. Legends: Arceus
Turns and values are agile / regular / strong. "Turns" is the box label.

| Move (rev) | Power; accuracy; category | Effect numbers |
| --- | --- | --- |
| Tri Attack (4692657) | 60/80/100; 100; Special | burn, frostbite or paralysis 30/30/50%; turns 2/3/4 |
| Dire Claw (4577630) | 45/60/75; 100; Physical | poison, paralysis or drowsy 50/50/80%; turns 2/3/4; crit stage -/+1/+2 |
| Mystical Power (4527955) | 55/70/85; 90, strong 100; Special | raises user's higher offence or defence pair (tie: offence); turns 2/3/4 |
| Springtide Storm (4512124) | 75/95/115; 80, strong 90; Special | 30/30/50%, turns 2/3/4: Incarnate raises user's offence and defence; Therian lowers target's |
| Power Shift (4682599) | none; Status | swaps user's offence and defence, raises action speed; turns 4/5/7 |
| Psychic (4685069) | 60/80/100; 100; Special | lowers target's defences; turns 2/3/4 |
| Psyshield Bash (4593171) | 55/70/85; 90, strong 100; Physical | raises user's defences; turns 2/3/4 |
| Sandsear Storm (4676153) | 75/95/115; 80, strong 90; Special | burn 30/30/50%; turns 2/3/4 |
| Spikes (4681955) | 30/40/50; 100; Physical | splinters; turns 2/3/4 |
| Stealth Rock (4686669) | 30/40/50; 100; Physical | splinters; turns 2/3/4 |
| Double Hit (4680615) | no power or accuracy; Status | user primed; turns 4/5/7 |

States (all 177 pages on the Arceus move list have a `LegendsMove` box). Rules from `Status condition`, rev 4680223:

| State | Moves whose box causes it (turns) | Rule | Number |
| --- | --- | --- | --- |
| Splinters | Pin Missile (4646891), Spikes, Stealth Rock, Stone Axe (4667045), Ceaseless Edge (4614422): 2/3/4; last two also crit stage -/+1/+2 | Hurt at end of each of its turns | Damage of a 25-power move from the user, type effectiveness applies, no random factor |
| Obscured | Mud-Slap (4692623), Octazooka (4647526), Mud Bomb (4690696), Shadow Force (4681219): 2/3/4. Lunar Blessing (4680932), Shelter (4578281): 3/4/5 | Hidden, more likely to evade | none seen |
| Primed | Double Hit 4/5/7; Victory Dance (4688229) 3/4/5 | Deals more damage | none seen |
| Fixated | Petal Dance, Outrage, Rollout, Ice Ball, Raging Fury: no turns in box | Locked onto last move; deals and takes more damage | none seen |

The status page also names Twice-Spiced Radish (primed) and Choice Dumpling (fixated), which are items.

## C. Abilities, held items, breeding
Read later by the main thread: Ability 4694494, Breeding 4674996, Arceus 4670638, Let's Go 4686418, Z-A 4683246. Abilities do nothing in play in all three games, except Flower Gift and Slow Start in Arceus and Stance Change, Disguise and Hunger Switch in Z-A. Breeding is absent in all three. Held items are absent in Let's Go and Arceus and present in Z-A. PKHeX stores an ability on a Z-A Pokemon (`PA9.cs` line 120).

Correction: the Damage page (4693660) gives primed 1.5 dealt, fixated 1.5 dealt and 1.33 taken. "None seen" above is about the Status condition page only. Fissure (4680656) does say it does not knock out at once in Z-A.

Second correction, read by the main thread: the 17 moves with a hit count come from the Z-A move list (4682830, power column), not from the move pages, so "0 as a number" is about the pages only. Explosion (4681312) and Self-Destruct (4692572) both say the user faints. The Plus Move page (4663448) was read in full: the damage bonus, the 70% cut against Rogue Megas, and 13 moves with their own Plus effect.

## Gaps
- Z-A stat-change multiplier, critical-hit rule.
- Z-A hit counts beyond the 17 moves, and HP costs as numbers for most moves; `Legends: Z-A` page not read for rules.
- Arceus number for obscured.
