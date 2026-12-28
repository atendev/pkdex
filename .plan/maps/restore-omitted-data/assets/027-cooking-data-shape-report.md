# Decision report: how cooking data and the missing Z-A items ship

Ticket: [027](../tickets/027-cooking-data-shape.md). Auto mode: a grilling subagent (`opus`) answered one round of 14 questions in the owner's place on 2026-12-27 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Files | one per food; one file; one per recipe | one per food, `versionGroups` on the row where games differ |
| Non-Berry ingredient values | food's file; item | food's file |
| Third donut star | 350; 360; marker | 350 |
| PKHeX donut table | check; value source; unread | check |
| Donut power budgets from Serebii | ship; gap | ship |
| Plush | 15 items; 5 items with levels | 15 items with `level` |
| Cherished Ring | two items; one | two. **Changed from the agent's proposal**: `-1` and `-2`, so neither looks like the main one |
| Shared names | match nothing; first match | match nothing, current names included |
| Red plush level 1 | no shop row; price 3 | no shop row |
| Pokéblock results table | leave out; ship | leave out, **on condition** that the constants reproduce it |
| Curry extras | ship; leave out | ship ratings, portions and gifts, with pkdex's own experience labels |
| Puffs and beans | as in the ticket | agreed, visitor chances out |
| Aprijuice | as in the ticket | agreed, **but** search pret before calling the stand a gap |
| Text key | `text` | agreed, rows by game where text differs |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Item count | 43 | 26 single names, 15 plushes, 2 rings |
| Aprijuice stand | ship its 5 drinks and price rule | pret holds both, so it is no longer a gap |
| Curry rarity | add Berry rarity and the friendship and experience numbers | Bulbapedia's Curry page lists them; the draft had only ingredient rarity |
| Platinum shop Poffins | ship with price 6400 | on Bulbapedia's page, price from pret |
| Gold Pokéblock and Poffin floor | pret's rule (above 50; 15) | ticket 016: pret wins a conflict |
| Sandwich piece counts, restaurant and café food | a new research ticket | no page read so far lists them |

## Checked for this ticket

- za-textport `0eb14d7`: 15 plush rows (2620 to 2634) and two Cherished Ring rows (2596, 2612).
- PKHeX `cd20cbe` `DonutInfo.Berries` against Bulbapedia Flavor (4686550) and Donut (4546081): 66 of 66 Berries equal on seven values.
- Serebii `legendsz-a/anshasdonuts.shtml` and `legendsz-a/canariplush.shtml`: budgets, chances and plush effects.
- Bulbapedia Red Canari Plush (4566558) and Cherished Ring (4566355).
- Bulbapedia Pokéblock (4604643), Poffin (4629830), Aprijuice (4482308), Poké Puff (4522035), Curry (4671300), Sandwich (4668725) and Donut (4546081), reread against the draft: 45 small and 44 large curry portions, 53 Berries with a rarity.
- pret pokeruby `5784633`, pokeemerald `d2e25d2`, pokeplatinum `458f659` and pokeheartgold `8b64f1e`: the files ADR 0005 lists for this ticket.

## Audit

Approved in round 2 of 5 by both seats: Claude (`claude-opus-5-6`) with 8 then 9, Gemini (`gemini-4-neon`) with 7 then 9. GPT was skipped: Copilot had 17 credits left, below its floor of 20.

| Problem | Raised by | Result |
| --- | --- | --- |
| Pokéblock rules used for Ruby and Sapphire without reading pokeruby | Gemini, blocking | fixed: pokeruby has the same rules |
| Two Serebii pages not in ADR 0005 | Gemini, blocking | fixed |
| Aprijuice messages lost their flavor | Gemini, blocking | fixed |
| New research ticket not in the answer | both, minor | fixed |
| `plushEffect` had no fields | Gemini, minor | fixed |
| Curry gift chance covers only the player's own Pokémon | Claude, minor | fixed |

No problem was declined.
