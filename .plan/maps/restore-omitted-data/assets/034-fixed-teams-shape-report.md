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
| Leon's `picks` | 3 in Single, 4 in Double Battles | after audit round 1. His page names Flat Rules, and Bulbapedia's Flat Battle page (4294559) gives the numbers, in a column for Generations 5 and 6. The Battle Stadium page (4545526) and Serebii's Battle Tower page state none |
| pret join key | mode, floor, class, species; held items only for a tie | after audit round 1. With held items in the key, two rows with a page error would lose their pret values |
| "Potential" double battles | not recorded | ticket 019 has no field for it on ordinary trainers either |

## Checks run

Pages were read through Bulbapedia's API at ticket 030's revisions, plus the Sword and Shield Battle Tower set list (4281323) and trainer list (4090446).

- **Leon.** 98 rows, 39 distinct by forme, item, moves and nature. All 39 are in the 922-row list. EVs differ between tiers for Seismitoad (Damp Rock) and Mr. Rime (Rocky Helmet); the list agrees with one version of each. Each tier has one Charizard.
- **Rentals.** 5 teams, 30 Pokémon, all level 50, no nature or EV field.
- **Trainer Hill join** by species and items: 32 of 32 international and 4 of 4 Japanese default rows match one team each; 0 of 4 replacement rows. With mode and floor fixed and items left out, 30 of 32 international rows still match one team. The other two are Kimberly and Francisco, both Pokéfans with three Unown, whom items tell apart.
- **Trainer Tower join**, with mode and floor fixed, the slot tables applied and order ignored: 52 of 52 international rows match one team by species, and 50 of 52 by species and items. An earlier trial compared order and did not fix the floor, and wrongly missed two Mixed Mode rows. 0 of 6 Japanese rows match.
- **Knockout Mode floor 7.** Priscilla and Charlotte hold other items on Bulbapedia than in pret. The page's items belong to Pokémon the game does not pick on that floor. By personality value those are female, and the ones picked for floor 7 are male, as on the page.
- **Class.** The matched teams use 34 Bulbapedia class names in Trainer Tower and 21 in Trainer Hill. A name that covers two pret classes does so by gender.
- **Shininess** worked out from the personality value and trainer ID agrees with Bulbapedia on all 182 joined Pokémon (108 in Trainer Hill, 74 in Trainer Tower), 3 of them shiny. Gender was not compared.
- **Friendship** varies: 255 on most, and 0, 50 or 100 on others.
- **Pyramid.** The code takes the floor round modulo 20 and caps the Pickup round at 20.

## Audit

Council, approved in round 2 of 5. The gpt seat was skipped both times: 17 Copilot credits left, and it needs more than 20.

| Round | claude (claude-opus-5-6) | gemini (gemini-4-neon) |
| --- | --- | --- |
| 1 | DISAPPROVE 6 | DISAPPROVE 6 |
| 2 | APPROVE 8 | APPROVE 9 |

- **Round 1, fixed:** two Mixed Mode rows wrongly listed as a gap; a join key without mode and floor; Leon's three Pokémon in Double Battles, which use four; no permission in ADR 0005 to read class numbers; the wording of `leads`; and `eReaderCards` missing from ticket 019's pointer.
- **Round 2, fixed:** the shininess count was still from the earlier trial. The claude seat recomputed it for all 74 Trainer Tower Pokémon.
- **Declined:** nothing.
