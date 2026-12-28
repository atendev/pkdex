# Decision report: how restaurant, café and stall food ships

Ticket: [037](../tickets/037-meals-stalls-shape.md). Auto mode: a grilling subagent (`opus`) answered one round of eight questions in the owner's place on 2026-12-27 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Files | `data/eateries/`; `data/cooking/`; `data/side-features/` | `data/eateries/`, five files |
| Item or Shop records | yes; no | no, the food never enters the bag |
| Paldea dishes | nested in the chain; one flat list | nested, each dish has one chain |
| Four missing power levels | assume 1; look further, else a marker | look further, else a `no-source` marker |
| Z-A cafés | three menus with prices per café; one drink list | three menus |
| X and Y restaurants | ship; leave out | ship, one block per game |
| Juice Shoppe | rules and Berry groups; juices only | rules and Berry groups, no result table |
| Alola food | with affection and beans; without | without, other files hold those |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Rare Candy for beans fed | ships in `alola-food.json` | same page, in no other ticket |
| Sushi High Roller access in X and Y | Bulbapedia's style 90 | Serebii names a quest instead; licensed source goes first |
| Places without a location ID | the city around them | keeps `location` a real ID |
| Field names | as in the ticket | the round settled what ships |

## Checked for this ticket

The 43 Bulbapedia pages ticket 035 lists were fetched again on 2026-12-27 and read by script. The Juice Shoppe, malasada, Pokémon Center café and four Lumiose restaurant pages were also read in full. Counted by script: 87 dishes with no name twice, 67 Juice Shoppe Berries with none twice, 126 café rows with 51 different names, 31 of them on the third menu, "Something else" (Fresh Water, Sparkling Water, Moomoo Milk, Warm Moomoo Milk).

New since ticket 035: the X and Y restaurant rules, the café owner's Rare Candy rewards, the four missing power levels, and Sushi High Roller's two menus in Paldea.

## Audit

Council: APPROVE in round 2 of 5. The `gpt` seat was skipped in both rounds because Copilot credits were too low (17, at or below 20).

| Round | claude (`claude-opus-5-6`) | gemini (`gemini-4-neon`) |
| --- | --- | --- |
| 1 | 8, APPROVE | 7, DISAPPROVE |
| 2 | 8, APPROVE | 10, APPROVE |

- Round 1, blocking: Sushi High Roller in Paldea has two menus by town, and a dish had no field for its town. Fixed with `locations`, and gemini approved the fix.
- Round 1, minor, all fixed: the third café menu was not counted, `mix` had no shape, "(×3)" branches were missed, Mythic Malasada's cycle had no start, and two facts about Sushi High Roller in Legends: Z-A had no field.
- Round 2, minor, fixed: the games of the Alola daily bonus and bean rewards were not listed as a possible gap.
- Round 2, minor, declined: the claude seat could not read Bulbapedia again because the site returned a bot check. That limits its check and names no error. It did match the X and Y restaurant prices, turns and rewards with Serebii.
