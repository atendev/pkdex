---
type: grilling
blocked_by: [005-unread-game-files, 007-creature-battle-gap-sources, 016-approved-no-licence-sources]
assets: [../assets/013-battle-values-rules-report.md, ../assets/013-za-base-experience.md, ../assets/013-status-rules.md, ../assets/013-stat-rules.md, ../assets/013-legends-moves.md]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T22:19:42Z
---

# Battle values and rules to add

## Question

Which battle values ship, and do the rules with no field today (stat formulas, status rules, Arceus effects) become data?

From research: Check the 88 Z-A base experience values that disagree with PKHeX `personal_za`, a possible bug in shipped data. Bulbapedia says abilities do not work in Z-A, but pkdex marks them present from the game dump.

## Done when

- [x] Each value accepted with its source or listed as a gap
- [x] Each rule given a field or a recorded reason

## Answer

Every battle value an allowed source states ships, and every rule becomes plain data unless it is arithmetic or has no number. All choices were made in auto mode on 2026-12-27: `(decided in auto mode)` by the grilling stand-in. Options and reasons: [report](../assets/013-battle-values-rules-report.md). The general rules of [ticket 009](./009-species-item-fields.md) and [ticket 010](./010-simulator-fields.md) hold. The formulas themselves are text in the schema docs. pkdex ships no calculator.

### The two questions from research

**The 88 Z-A base experience values are wrong, and this is a bug.** `personal_za` is right. The za-textport dump holds the parts of the value, and `ceil(base stat total x 0.2, 0.35 or 0.5 by evolution stage) + addend` gives the PKHeX number on 514 of 514 formes ([check](../assets/013-za-base-experience.md)). No Z-A source is read for the field, so readers get the number of an older game.

- `baseExperience` for `legends-za` and `mega-dimension` comes from `personal_za`: 88 corrected and 49 new Megas filled. Those Megas exist in no other game, so their top-level value is filled too.
- The build runs the formula above against the dump and fails on a difference.
- `scripts/history/pkhexSource.ts` says the Z-A table is not read because the dump holds the same table. That comment is wrong for this field and changes.

**Abilities in Z-A are stored but do nothing in play.** Bulbapedia calls them "functionally absent" in Let's Go, Legends: Arceus and Z-A, while the games' own tables hold ability numbers for all three. Both are true, so the mechanics table gets a new state, `stored`: the game's data holds the value, the value ships, and the mechanic has no effect in play.

| Mechanic | Let's Go | Legends: Arceus | Z-A and Mega Dimension |
| --- | --- | --- | --- |
| Abilities, hidden abilities | `absent` to `stored` | `not-in-sources` to `stored` | `present` to `stored` |
| Breeding (egg groups, hatch cycles) | `not-in-sources` to `stored` | `not-in-sources` to `stored` | `not-in-sources` to `stored` |
| Effort yield | `not-in-sources` to `stored` | `present` to `stored` | `present`, unchanged |
| Held items | `absent` | `absent` | `present` |

- Values come from PKHeX's `gg` and `la` tables and the dump. The rows of the new Z-A Megas that copy the base species' ability slots stay unread (ADR 0004).
- `hiddenAbilityUnreleased` stays `no-source` in these games.
- `battle-rules.json` lists the abilities known to act anyway: Flower Gift (Cherrim) and Slow Start (Regigigas) in Arceus; Stance Change (Aegislash), Disguise (Mimikyu) and Hunger Switch (Morpeko) in Z-A. The docs say "known", because the Z-A battle page mentions other passives.
- Two new mechanics, `accuracy` and `pp`, are `absent` in the Z-A groups and `present` elsewhere. `Move.accuracy` and `Move.pp` read `did-not-exist` there. Five Z-A move boxes on Bulbapedia fill an `accuracy` parameter: the build ticket reads those five first and brings them back if they show a real Z-A accuracy.

### Move values

| Value | Decision | Source |
| --- | --- | --- |
| Z-A `ailments`, `statChanges` | ship where the move's box or official description names one. A stat change is one stage. A known effect with an unknown chance ships with `chance` as `no-source` | `bulbapedia` |
| Z-A effect not named | none, for a damaging move whose official description names no effect: the rule Arceus already uses. A status move needs a statement, else `no-source` | `bulbapedia` |
| Z-A `duration` | seconds: Bulbapedia agrees on 62 of 67. Meteor Beam 15, Plasma Fists 15 and Rage Fist 8 come from Bulbapedia, because the dump's 0 means none. The dump wins on Power-Up Punch (4.5) and Spicy Extract (30). All five are recorded conflicts | `za-textport`, 3 from `bulbapedia` |
| Z-A `ohko` | `false` on Fissure and Sheer Cold, the two such moves in the game. Sheer Cold always freezes | `bulbapedia` |
| Z-A `multihit` | the 17 base moves whose power reads `xN` in the move list (revision 4682830) | `bulbapedia` |
| Z-A `hpCut` | Substitute 1/8; Self-Destruct all HP; Explosion only if its own text says the user faints. Never taken from silence | `bulbapedia` |
| Plus Move power (253) and seven Rogue Mega variants (moves 40, 84, 86, 202, 341, 670, 710) | the dump's own row ships. Bulbapedia's Plus figure is that number times 1.2, which is the Plus Move bonus below, so it is recorded and not shipped | `za-textport` |
| Arceus Spikes, Stealth Rock | category physical, power 40, accuracy 100, Agile 30, Strong 50 | `bulbapedia`; Serebii agrees on the category |
| Arceus Double Hit | category status, no power or accuracy, makes the user primed | `bulbapedia`; Serebii agrees on the category |
| Arceus Tri Attack, Dire Claw | new `ailments[].oneOf`: one chance over several statuses. 30% (Strong 50%) and 50% (Strong 80%) | `bulbapedia` |
| Arceus Springtide Storm | new `statChanges[].forme`: Incarnate raises the user's stats, Therian lowers the target's. 30%, Strong 50% | `bulbapedia` |
| Arceus Mystical Power | new `statChanges[].when`: `higher-offense` or `higher-defense`. A tie counts as offense | `bulbapedia` |
| Arceus Power Shift | new `swapsStats`: pairs of stats the user swaps | `bulbapedia` |
| Arceus Sandsear Storm | burn 30%, Strong 50%. The box states it, and a missing "may" in the description contradicts nothing | `bulbapedia` |
| Arceus Psychic, Psyshield Bash | stat changes and turns ship; `chance` is `no-source`, since the text says "may" and no page gives a number | `bulbapedia` |
| Arceus obscured, primed, fixated, splinters | `ailments[].volatile` codes on the moves that cause them, with `styles.turns` where the box has them | `bulbapedia` |
| Blizzard, Generation 1 | freeze chance 30 in `red-green-japan` and `blue-japan` | `bulbapedia` |
| Swift, Generation 1 | accuracy 100 in the same two groups | `bulbapedia` |
| Colosseum Shadow Rush | its official description becomes `flavorText` | `bulbapedia` |
| `effect` before Emerald and before Platinum | PokeAPI's change rows become history of `effect` | `pokeapi` |

### Creature, name and presence values

| Value | Decision |
| --- | --- |
| Friendship of Hoopa Unbound and Galarian Stunfisk (50) | optional `Forme.baseFriendship` in the two Z-A groups, where it differs from the species. Source `za-textport`, checked by PKHeX |
| Older names | `name` becomes a history field of moves, abilities and items, from Bulbapedia. IDs never change. `get` accepts an old name as an alias when it matches one record only |
| Bag pocket per game | `pocket` becomes a history field, by generation, from Bulbapedia. Side games are `no-source` |
| National Pokédex | the record lists the groups of Generations 1 to 6 and Brilliant Diamond and Shining Pearl. `introducedIn` is 1; a note says the name dates from Generation 3. Colosseum and XD stay `no-dex`, Champions is `no-source` |
| Champions abilities | `@pkmn/mods` moves to 0.11.3. The 89 abilities it marks `Unobtainable` read `absent`; `simple` stays `unknown`. The docs say this means "no Pokémon can have it, per Showdown" and can change with a Champions update |

### Rules

| Rule | Field |
| --- | --- |
| Status conditions | `dex.statusConditions` grows from 2 to 14: burn, freeze, frostbite, paralysis, poison, bad poison, sleep, drowsy, confusion, infatuation, obscured, primed, fixated, splinters. Each rule names its version groups and can hold damage share (and its growth for bad poison), damage dealt and taken, Speed, chance to fail to act, thaw chance, minimum and maximum turns, immune types and capture bonus. `replaces` becomes optional |
| Cures by move | `Move.cures`: `[{status, target}]`, with history. It does not repeat `thawsTarget` |
| Rest in Arceus | `ailments`: drowsy on the user, 4 turns |
| Shaymin's reversion | `Forme.revertsOn`: `['freeze', 'frostbite']` on the Sky Forme. No source was found for Z-A |
| Snow in Arceus | `inflictedMoreIn: ['snow']` on frostbite and `failsMoreIn: ['snow']` on drowsy. No chance exists on any page |
| Stat formulas | new `stat-rules.json`, `dex.statRules`: for each set of version groups a `formula` ID, its constants, IV or DV range, the kind of training value, caps, nature multipliers, friendship bonus, hyper training level and result, and the Let's Go CP constants. The schema docs write out each formula with a worked example. HP of a species with base HP 1 is 1 |
| Stat experience, awakening values, Stat Points | training kinds in the same file. The stat experience a species gives is its base stats, so no species field is added |
| Training items | `items` in the same file: `{item, stats?, amount, upTo?, atCap: 'refuses' or 'clamps', minLevel?}`, the Let's Go candy cost table, and the Pokérus, Macho Brace and Power item effects. Includes the berries that lower effort values |
| Effort levels | stay in `dex.effortLevels`. `stat-rules.json` points to it |
| Stage multipliers, critical hits | new `battle-rules.json`, `dex.battleRules`. Arceus has its own row of one stage (1.5 and 2/3) |
| Z-A Speed and cooldown | same file: above 25 Speed, 3 seconds less for each 100 Speed; wait of 3 to 60 seconds; marked as community evidence, since the page rests on a fan video |
| Plus Move bonus, frame rate | same file: 1.2, or 1.3 when super effective; 25% through protection; 30 frames a second on Switch, 60 on Switch 2 |

**Which source decides a rule**

- Bulbapedia's statement about a generation covers that generation's main games only. Let's Go, Colosseum, XD, Legends and Champions get a value only where a page or table names them, else `no-source`.
- `@pkmn/sim` holds these numbers inside functions. It is a check read by hand, not a source.
- Generation 1 and 2 paralysis (25% or 63/256), Generation 2 sleep and thaw, and accuracy stages of Generations 2 to 4 differ between sources. pret decides where it has the game ([ticket 016](./016-approved-no-licence-sources.md)). Without pret the value is `no-source` and the conflict is listed.
- Rest's sleep length also differs between two Bulbapedia pages, so it follows the same rule.
- Arceus frostbite keeps the shipped 1/12. The Freeze page's 1/16 is recorded as a conflict; Serebii is tried as a check.
- Let's Go stats and CP use PKHeX's rounding, because Bulbapedia's two pages disagree and `@pkmn` matches PKHeX on the stats.
- `immuneTypes` must agree with the type field `immuneTo` from ticket 010, or the build fails.

### Not shipped

| Item | Reason |
| --- | --- |
| A stat, damage or CP calculator | Code |
| Losing values of source conflicts | Not the game's value. The docs list each with its winner |
| Pre-DLC patch states | A version group holds its final patch |
| PKHeX rows that repeat another forme, the dump's legacy move table | Repeats, or another game's data |

### Listed gaps, for `docs/limitations.md`

- **Champions:** catch rate, friendship, evolution, learnsets of 18 formes, Speed under paralysis, statuses other than freeze, paralysis and sleep, critical hits.
- **Legends: Arceus:** `critRatio` of 20 moves, `hpCut` of 173 moves, the vetoed values of Rest, Head Smash and Draining Kiss, turn counts of statuses, the drowsy fail chance, sizes of the obscured effect and of the snow effect.
- **Z-A:** effort caps, training item amounts unless the dump's item table has them, hyper training level, size of a stat stage, critical hits, status durations and damage rates, hit counts beyond the 17 moves, most `hpCut`, two `critRatio` values, the unit of range and the meaning of 99.
- **Colosseum, XD and Let's Go:** status rules, stage tables and, for Colosseum and XD, training caps and catch rate, friendship and similar fields; the Shadow type chart.
- **Japanese Generation 1:** species fields with no table of its own.
- **Other:** weight of Eternamax Eternatus; priority, target and flag changes inside a generation, not checked on Bulbapedia.

### To check while building

Coverage of official Z-A descriptions was sampled on 15 moves, older names on 4 entries and bag pockets on 1 item. The count of Z-A stat changes (about 27) is a rough keyword match. Each can still turn into gaps.

The constants of the damage, catch and experience formulas, the same-type, weather, terrain and screen multipliers, and friendship gains are accepted in principle for the same two files. No source has been checked, so they get a research ticket.
