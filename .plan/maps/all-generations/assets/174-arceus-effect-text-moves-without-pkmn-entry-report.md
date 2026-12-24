# Ticket 174: the Legends: Arceus effect texts of the 24 moves with no `@pkmn` entry

Auto mode, child of the master. Questions and recommendations came from the main thread. The grilling subagent (sonnet) decided.

## Result

`effect` and `shortEffect` of the 24 moves become `no-source` in `legends-arceus`. This ticket decides. A build ticket ships it.

## Evidence

A fixture build at `740c1a5`, counting the moves present or unknown in each group that spec 2.1 rule 5 covers:

| Group | Moves | Marked `no-source` | Show the top-level text | No top-level text |
|---|---|---|---|---|
| `legends-arceus` | 177 | 153 | 24 | 0 |
| `legends-za` | 340 | 339 | 0 | 1 (Nihil Light) |
| `mega-dimension` | 340 | 339 | 0 | 1 (Nihil Light) |

The two texts have the same counts. The 24 are exactly the moves in `tables/move-introduced-in.json`. None has a text redaction.

The text against the Legends: Arceus sources:

| Move | Scarlet and Violet text | Legends: Arceus | Held as |
|---|---|---|---|
| Barb Barrage | 50% poison | 30% | shipped |
| Bitter Malice | lowers Attack | 30% frostbite, no stat change | shipped |
| Bleakwind Storm | 30% lowers Speed | 30% frostbite, no stat change | shipped |
| Esper Wing | raises Speed by 1 stage | no stat change | shipped |
| Lunar Blessing | heals 1/4 | heals 1/2 | shipped |
| Mountain Gale | 30% flinch | no ailment | shipped |
| Shelter | Defense +2 | Defense and Sp. Def +1 | shipped |
| Take Heart | Sp. Atk and Sp. Def +1 | all four +1 | shipped |
| Triple Arrows | Defense -1, 30% flinch | Defense and Sp. Def -1, no ailment | shipped |
| Victory Dance | Attack, Defense and Speed +1 | Attack, Defense, Sp. Atk and Sp. Def +1 | shipped |
| Wildbolt Storm | 20% paralysis | 30% | shipped |
| Dire Claw | may cause sleep | drowsy | Bulbapedia row, field ships `no-source` |
| Psyshield Bash | Defense +1 | Defense and Sp. Def +1 | Bulbapedia row, field ships `no-source` |
| Sandsear Storm | 20% burn | 30% | Bulbapedia row, field ships `no-source` |
| Springtide Storm | lowers Attack | Attack, Defense, Sp. Atk and Sp. Def, up for the user or down for the target | Bulbapedia row, field ships `no-source` |

No contradiction found in what pkdex holds: Ceaseless Edge, Chloroblast, Headlong Rush, Infernal Parade, Mystical Power, Power Shift, Raging Fury, Stone Axe and Wave Crash.

Trial: the skip condition for unlisted moves was changed to let every field of `UNSOURCED_MOVE_FIELDS` through. A second fixture build differed in these 24 move files and `manifest.json`, and each file only by the two markers. With the edit in place, `bun test tests/history tests/gate` gave 654 pass, 0 fail. The edit was then reverted.

## Decisions

| # | Question | Options | Choice | Who |
|---|---|---|---|---|
| 1 | What the texts ship | `no-source`; the Scarlet and Violet text; sentences by pkdex; lift the prose ban | `no-source`. Spec rule 5 says so, and the 153 other moves do it | subagent, as recommended |
| 2 | Which moves | all 24; only those shown to contradict | All 24. The rule goes by field and game, and finding no contradiction does not show that a text fits | subagent, as recommended |
| 3 | Which fields | both; one | Both, where the top level has the text. A redaction still removes the field with no marker | subagent, as recommended |
| 4 | `type`, `category`, `priority`, `target`, `flags` | leave; mark | Leave. Rule 5 gives the base value unless a difference is known | subagent, as recommended |
| 5 | Gap record | one row; none | One row for the texts of all 177 moves. The subagent first asked to fold the ticket 001 row in, then agreed to leave it, since it covers other fields and later rows supersede earlier ones in that file | subagent |
| 6 | Build here | decide only; build | Decide only. The map says planning tickets decide and `task` tickets build | subagent, as recommended |
| 7 | Scope of the fix | `legends-arceus`; every group | `legends-arceus`. The subagent first preferred a general fix and withdrew it on the counts above | subagent |

The subagent was told 14 texts contradict. The trial build showed Esper Wing does too, so the count is 15. That only strengthens choice 1.

## Audit

One seat (claude haiku). Gemini was skipped because its weekly quota is used up, and GPT because Copilot has 17 credits and the council needs more than 20. APPROVE in round 1: claude 8.

- Rebutted, minor: the seat had not checked that the 24 are exactly the moves in `tables/move-introduced-in.json`. The build count intersected the two lists: the table holds 24 moves and all 24 are the ones that show the top-level text.

The commit question was skipped, as the master's brief says.
