# 013: status condition rules (read 2026-12-27)

Source: Bulbapedia wikitext (BP). Cross-check: `@pkmn/sim` 0.11.2 (MIT), read by hand. "n/g" = the pages read give no number. Game groups are BP's generations; Colosseum/XD and Let's Go are covered only where named. Fractions are of max HP.

## Revision ids

Status condition 4680223; Burn 4693411; Freeze 4693415; Paralysis 4693408; Poison 4693422; Sleep 4694577; Confusion 4691247; Infatuation 4684676; Catch rate 4694755; Damage 4693660; Move mastery 4682366; Pokémon battle (Legends: Z-A) 4596391; Plus Move 4663448 (not used); Pokémon Legends: Z-A 4683246 (not used); Pokémon Champions 4693396.
No page: Frostbite, Drowsy (both live in Freeze/Sleep/overview), Obscured, Fixated, Stance swap. "Primed" redirects to the overview.

## Burn

| Games | HP per turn | Other |
|---|---|---|
| I | 1/16 | Attack halved |
| II | 1/8 | same |
| III-VI | 1/8 | physical damage x0.5 (Facade exempt from VI) |
| VII on | 1/16 | same |
| LA | 1/12 | physical damage x0.5 |
| Z-A | n/g | physical damage x0.5 |

Immune: Fire types (I-II: only to Fire moves; II Tri Attack can; III on: always). Timing: after own action in I-II, end of turn III on. Cures: Refresh, Rest, Heal Bell, Aromatherapy, Sparkling Aria, Psycho Shift, Haze (I, opponent).

## Freeze and frostbite

| Games | Thaw | Other |
|---|---|---|
| I | never on its own | cannot act |
| II | 25/256, end of turn (overview says 10%) | cannot act |
| III-IX | 20% per turn | cannot act |
| Champions | 25% on move attempt; certain on 3rd turn | cannot act |
| Z-A | duration n/g | cannot move or use most moves |
| LA frostbite | turns n/g | 1/12 HP (Freeze page says 1/16); special damage x0.5 |

Immune: Ice types (I-II: only to Ice moves; II Tri Attack can; III on: always); harsh sunlight. LA frostbite: Ice types.
Thaw by being hit: I Fire moves except Fire Spin, or opponent's Haze; II Fire except Fire Spin and Hidden Power, Tri Attack 33.3%; III on damaging Fire (Hidden Power from IV); Scald VI on; Steam Eruption, Scorching Sands, Matcha Gotcha also listed (VI on; later moves simply postdate).
Self-thaw moves: Flame Wheel, Sacred Fire, Flare Blitz, Fusion Flare, Scald, Steam Eruption, Burn Up, Pyro Ball, Scorching Sands, Matcha Gotcha. LA frostbite: Flame Wheel, Flare Blitz.
Shaymin: Sky reverts to Land when frozen (IV on) or frostbitten (LA).

## Paralysis

| Games | Speed | Full paralysis |
|---|---|---|
| I-VI | x0.25 | 25% |
| VII-IX | x0.5 | 25% |
| Champions | x0.5 (inferred, not restated) | 12.5% |
| Z-A | movement slower, n/g | n/g |

LA: replaced by nothing on the pages read; LA paralysis numbers n/g.
Immune: I, not by damaging moves of own type; Electric types from VI. Cures: Refresh, Rest, Heal Bell, Aromatherapy, Psycho Shift, Smelling Salts.

## Poison and bad poison

| Games | Poison | Bad poison |
|---|---|---|
| I | 1/16 | n/16, counter rises; cap 15 x floor(HP/16) |
| II | 1/8 | n/16; reverts to poison on switch and after battle |
| III-IV | 1/8 | n/16; stays on switch (counter resets); stays after battle |
| V on | 1/8 | n/16; counter resets on switch; becomes poison after battle |
| LA | 1/6, after every action; cured after set turns (n/g) | n/g |
| Z-A | continuous, rate n/g; out of battle 1 HP / 3 s | faster, n/g; stays bad poison after battle and switch |

Immune: Poison types; Steel from III (II: Steel immune to Poison-type moves, not Twineedle). Out of battle (before V): 1 HP per 4 steps; faints I-III, stops at 1 HP in IV (XD: last party member stays at 1 HP; Colosseum: Revive does not clear poison). Cures: as burn (Refresh, Rest, Heal Bell, Aromatherapy).

## Sleep and drowsy

| Games | BP turn range | Turns unable to act |
|---|---|---|
| I | 1-7 (Stadium 1-3) | wake turn also lost |
| II | 2-8 (Stadium 2, Battle Tower 2-4) | can act on wake turn |
| III-IV | 2-5 | 1-4 |
| V on | 2-4, equal odds | 1-3 |
| Champions | 2-3 (2,3,3 weighting) | 1-2 |

Rest: Sleep page says 2 turns lost; overview says 3 turns not counting Rest's turn. Conflict as written.
Counter resets on switch: V only. Allowed: Snore, Sleep Talk (II on).
Cures: Uproar (III-IV also ongoing), Heal Bell, Aromatherapy, Wake-Up Slap.

| Drowsy | Damage taken | Fail to act | Other |
|---|---|---|---|
| LA | x1.33 from direct damage | yes, chance n/g (higher in snow) | cured by Spark, Volt Tackle, Wild Charge; Rest gives 4 turns |
| Z-A | n/g | n/g | cooldowns x2; duration n/g (moves' cooldowns 3-60 s) |

## Confusion (volatile)

| Games | Self-hit | Turns |
|---|---|---|
| I-VI | 50% | 2-5 |
| VII on | 33% | 2-5 |
| Z-A | moves irregularly; duration n/g | n/g |

Self-hit: typeless physical, power 40, no crit or STAB. Burn halves it through IV. Gen I-specific turn range is not given separately.

## Infatuation (volatile)

50% fail to act while the source is on the field; ends when either leaves. BP page states one value for all games. Cures: Mental Herb; Oblivious immune. Existing infatuation blocks another.

## Legends: Arceus volatile states

| State | Number on pages |
|---|---|
| Fixated | deals x1.5, takes x1.33 |
| Primed | deals x1.5 |
| Obscured | evasion up, amount n/g |
| Splinters | 25-power hit with type effectiveness per turn end; 3 turns (agile 2, strong 4) |
| Power/Guard Boost, Drop; Critical boost | n/g |
| "Stance swap" | not found on any page read |

Turn counts of fixated, primed, obscured and drowsy: n/g. All LA non-volatile statuses have set turn counts (n/g), wear off after battle and can overwrite each other.

## Capture bonus

| Games | Sleep/freeze | Par/psn/brn |
|---|---|---|
| I | threshold 25; +10 in shake step | 12; +5 |
| II | +10 | 0 |
| III-IV | x2 | x1.5 (Ruby/Sapphire: none for bad poison) |
| V | x2.5 | x1.5 |
| VI-IX, LGPE | formula has bonus_status; values not restated | same |
| LA | x2 for any status | x2 |
| Z-A | drowsy or frozen x1.5 | x1.2 (catch window x1.2, alpha x3, overrides status) |

Colosseum/XD: n/g.

## @pkmn/sim cross-check

Every number is inside handler functions (damage, randomChance, random, Math.floor); none is a plain data field. Condition files read: base and gen1-7. No Champions mod; `gen8legends` has no conditions file; no LA, Z-A, LGPE or Colosseum statuses.

Agrees: burn 1/16 (base, VII on) and 1/8 (gen6 and earlier); paralysis x0.5 base, x0.25 gen6 and earlier, 1/4 full; thaw 1/5 (III on), 25/256 (II); sleep upper-exclusive ranges giving 1-7 (I), 2-5 (III-IV), 2-4 (V on); confusion 33/100 (VII on), 1/2 earlier; psn 1/8 (1/16 gen1); tox n/16, stage cap 15; attract 1/2.

Disagreements:
1. Gen I-II full paralysis: sim 63/256; BP 25%.
2. Gen II sleep: sim counter 2-7 (comment: 1-6 turns lost); BP 2-8. BP's own link-battle odds list only 2-7.
3. Gen II thaw: sim matches the Freeze page's 25/256, not the overview's 10%.
BP internal: LA frostbite 1/12 vs 1/16; Rest sleep length.

## Gaps

- LA: turn counts, drowsy fail chance, paralysis numbers, frostbite fraction, evasion and boost sizes.
- Z-A: every status duration and damage rate (only drowsy x2, burn x0.5, out-of-battle poison, capture bonus).
- Champions: only freeze, paralysis, sleep changes found; the rest unverified, not assumed equal to IX.
- Let's Go and Colosseum/XD: no status numbers of their own found; unverified that they follow VII and III. Shadow states (Hyper, Reverse Mode) not checked.
- Capture multipliers for VI-IX and LGPE.
- Item cures not tabulated. Z-A Shaymin reversion not checked.
