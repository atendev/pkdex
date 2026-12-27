# Decision report: battle values and rules to add

Ticket: [013](../tickets/013-battle-values-rules.md). Auto mode, 2026-12-27. The main thread wrote the questions, and a grilling stand-in (`opus`) answered them in one round. Nothing was marked as needing the owner.

## Decisions in auto mode

| Question | Options | Choice | Reason |
| --- | --- | --- | --- |
| Z-A base experience | `personal_za`; keep shipped | `personal_za` | the dump's own parts give the same number on 514 of 514 |
| Abilities, breeding, effort without effect | mark absent and drop values; leave; new state `stored` | `stored` | no value is lost and none implies an effect |
| Z-A accuracy and PP | keep `no-source`; two new mechanics | two new mechanics | the game has neither |
| Z-A effects | ship from boxes and descriptions; leave | ship | stated by an allowed source. The stand-in limited "names no effect" to damaging moves and kept `hpCut` out of it |
| Unknown chance of a known effect | drop the effect; mark the chance | mark the chance | keeps the part that is known |
| Duration conflicts | dump always; dump except where its 0 is false | the second | three moves have a duration the dump lacks. The main thread proposed the dump for all five |
| Plus and Rogue Mega numbers held back | leave; ship the dump's | ship the dump's | it is the game's own table |
| Arceus effects with no field | new small fields; leave as gaps | new fields | Psychic and Psyshield Bash changed from "stay a gap" to "ship, with the chance marked" |
| Status conditions | keep 2; widen to 14 | widen | plain numbers |
| Conflicts on Generation 1 and 2 | Bulbapedia; simulator; pret decides | pret decides | ticket 016 |
| Champions paralysis Speed | infer 0.5; gap | gap | no page states it |
| Cures, reversion, snow | text only; fields | fields | the stand-in split one snow field into two, because it means two things |
| Stat formulas | docs only; constants as data; a calculator too | constants as data | a calculator is code |
| Training items | in the stat file; on the item | in the stat file | they depend on the game group |
| Champions abilities | `absent`; `unknown` | `absent` | the source labels them |
| Old names | history field; also as aliases | both | an alias is never an ID |
| Losing values, patch states, repeated rows | ship; leave out | leave out | not the game's value, or repeats |

## Checks run

- Base experience of all 514 Z-A formes against two extractions and the built package: 377 right, 88 wrong, 49 empty.
- PKHeX's `gg` and `la` tables and the dump hold ability numbers. `PA9.cs` line 120 stores an ability on a Z-A Pokémon.
- Bulbapedia, read again by the main thread: Ability 4694494, Breeding 4674996, Legends: Z-A 4683246, Let's Go 4686418, Blizzard 4688191, Swift 4649338. In audit round 2: Effort values 4685904, Pomeg Berry 4692614, Plus Move 4663448, the Z-A move list 4682830, Curse 4680601, Explosion 4681312, Self-Destruct 4692572, Power Shift 4682599.
- Read for ticket 007 and not again: Cooldown 4682827 (Speed rule and frame rate), Substitute 4681208.
- Everything else comes from three research helpers: [status rules](./013-status-rules.md), [stat rules](./013-stat-rules.md), [Legends moves](./013-legends-moves.md).

## Audit

Approved in round 3 of 5. The `gpt` seat was skipped in every round, because 17 Copilot credits were left.

| Round | claude (`claude-opus-5-6`) | gemini (`gemini-4-neon`) |
| --- | --- | --- |
| 1 | 7, disapprove | 6, disapprove |
| 2 | 8, approve | 7, disapprove |
| 3 | 9, approve | 9, approve |

- **Round 1, fixed:** status rules without a field (splinters, confusion, poison outside battle, thawing), candidates that were not listed, missing proof for `stored`, a disagreement on primed and fixated, Berries without a source or shape.
- **Round 2, fixed:** the Berry rule now names Generation 4, and the Plus Move and frame rate rows name their pages. Fields were added for reset rules, narrower immunities and capture bonuses. Explosion's HP cost ships, because its full Z-A text was read.
- **Round 2, rebutted:** the Generation 4 Berry threshold stays "above 110", as Bulbapedia states on two pages. The reviewer dropped the point.
- **Added by the main thread in round 2:** the Plus Move effects of 13 single moves, the hit counts of variants, and the 70% cut against Rogue Megas. They come from the pages read for the check.
- **Declined:** none.
- **Left for the build:** one Z-A cooldown on Bulbapedia differs from the dump, and the research did not note which move. The build compares them.
