# Decision report: rental teams, random rosters, Pyramid items and Japanese tower rows

Ticket: [034](../tickets/034-fixed-teams-shape.md). Auto mode: a grilling subagent (`opus`) answered one round of nine questions in the owner's place on 2026-12-27 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Leon's rosters | pools; trainer battle | pools, since the sets are shared. **Added** `every: 10` for the top rank |
| Gigantamax | forme ID; flag | forme ID in `dynamaxes` |
| Rentals | same file; own file | same file |
| World Tournament lists | trainer battles; pools | trainer battles, and ticket 029's border rule is replaced |
| Modes and tournaments | one key; two | two. **Against the agent's proposal** of `course` for both: a tournament is not a course |
| Pyramid items | in the Emerald file; own file; pickups | in the Emerald file |
| Japanese rows | ship; leave out | ship. "English only" is about text. The field is `edition`, **not the agent's** `release`, which `CONTEXT.md` uses for a pkdex package |
| Mark international teams too | yes; no | yes, defined by what the cartridge holds |
| ADR 0005 | new update | new update, with its own join key. **Added**: unmatched rows ship from Bulbapedia alone |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Number for the top rank | 11 | the page counts eleven ranks and labels the last MAX |
| `floors` in `when` | added | the page states floors, and a trainer's team changes with the floor |
| "Potential" double battles | not recorded | ticket 019 has no field for it on ordinary trainers either |

## Checks run

Pages were read through Bulbapedia's API at ticket 030's revisions, plus the Sword and Shield Battle Tower set list (4281323) and trainer list (4090446).

- **Leon.** 98 rows, 39 distinct by forme, item, moves and nature. All 39 are in the 922-row list. EVs differ between tiers for Seismitoad (Damp Rock) and Mr. Rime (Rocky Helmet); the list agrees with one version of each. Each tier has one Charizard.
- **Rentals.** 5 teams, 30 Pokémon, all level 50, no nature or EV field.
- **Trainer Hill join** by species and items in order: 32 of 32 international and 4 of 4 Japanese default rows match one team each; 0 of 4 replacement rows.
- **Trainer Tower join**, with the slot tables applied to every floor: 50 of 52 international rows match; the 2 misses are in Mixed Mode. 14 of the 50 match the same trainer at two floor positions, because the trial did not fix the floor. 0 of 6 Japanese rows match. Class was not part of either trial.
- **Shininess** worked out from the personality value and trainer ID agrees with Bulbapedia on all 178 joined Pokémon, 3 of them shiny. Gender was not compared.
- **Friendship** varies: 255 on most, and 0, 50 or 100 on others.
- **Pyramid.** The code takes the floor round modulo 20 and caps the Pickup round at 20.

## Audit

Pending.
