# Decision report: Represent mechanics that did not exist yet

The ticket ran in auto mode. The main thread wrote two rounds of questions with options and a recommendation each. A grilling subagent on `sonnet` decided them. A single-mode council audit (Claude seat on `haiku`, with the Gemini and GPT seats skipped at the user's request) approved in round 4. The resolution is in [the ticket](../tickets/006-missing-mechanics.md).

## Evidence gathered by the main thread

The main thread probed the installed `@pkmn/dex` with `Dex.forGen(n)`:

- Gen 1 base stats give `spa === spd`. Gengar has 130 and 130.
- Gens 1 and 2 have one standard ability, the placeholder, but species still list one. Gengar has `{0: Levitate}`.
- Natures are `Future` in Gens 1 and 2 and standard from Gen 3.
- Gen 1 standard items are balls and evolution stones only. Leftovers is `Future`.
- No species has an H slot in Gens 1 to 4. In Gen 5, 577 do.
- Crunch and Thunder Punch are special in Gens 1 to 3 and physical in Gen 4.
- Gen 1 still gives Nidoran-F a gender ratio and Pikachu egg groups, so `@pkmn` shows nothing about gender or breeding being missing.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Where "no such thing" lives | (a) a mechanics record on VersionGroup only (b) inline sentinels only (c) both, with `null` in overlays | (c). An absent overlay field already means "same as snapshot". | grilling subagent, accepting the recommendation |
| 2 | Mechanic states | (a) one three-state enum (b) existence states plus variant shapes (c) free text | (b). `present / absent / not-in-sources`, plus `split / combined` and `per-move / by-type`. | subagent, accepted |
| 3 | Closed list of mechanics | the six the ticket names, or those plus gender, breeding and effort values | Six keys. The subagent first accepted nine, then dropped three in round 2. | subagent, revised in round 2 |
| 4 | Gen 1 Special stat | (a) six keys with `spa === spd` (b) an `spc` key (c) `spd: null` | (a). `@pkmn` models Special this way. | subagent, accepted |
| 5 | Category before Gen 4 | (a) `@pkmn`'s type-derived value (b) `null` (c) a category on the type record | (a). It is the value the game used. | subagent, accepted |
| 6 | Evidence for a row | (a) allowed sources with a build check (b) general knowledge (c) pret and PKHeX | (a). A row the build cannot cite is `not-in-sources`. | subagent, accepted |
| 7 | Marker for "no source" | (a) an `unsourced` list in the overlay (b) the gap list only (c) an exceptions file | (a). `null` stays reserved for "no such thing". | subagent, accepted |
| 8 | Legends-only and other game-only mechanics | (a) not modelled, put on the gap list (b) mechanic keys now | (a) | subagent, accepted |
| 9 | Consistency with presence | an absent mechanic means none of its entities are present | yes, as a validation rule checked against the presence ticket's output | subagent, accepted |
| 10 | How leaks are stripped | (a) the mechanics table drives it (b) drop anything `Future` | (a). An unexplained leak fails the build. | subagent, accepted |
| 11 | Abilities value where the mechanic is absent | `null` or `{}` | `null` | subagent, accepted |
| 12 | Wild held items | the mechanic says whether holding exists, and the wild held items ticket owns the no-rows marker | accepted | subagent, accepted |
| 13 | Types and the type chart | presence ticket and history-fields ticket, no mechanic key | accepted | subagent, accepted |
| 14 | Category changes from Gen 4 on | plain history under `per-move` | accepted | subagent, accepted |
| 15 | Row granularity | (a) an explicit row for each of the 32 groups (b) generation rows with overrides | (a) | subagent, accepted |
| 16 | Gender, breeding and effort values | (a) keep with `not-in-sources` rows (b) drop, with gap rows (c) relax the standard | (b). The history-fields ticket adds a key if it makes one of those fields history. | subagent, accepted |
| 17 | Expected rows for the six keys | the table in the ticket | accepted. `not-in-sources` means unsourced, and Let's Go natures are present by default. | subagent, accepted |
| 18 | Validation set | seven rules | accepted. The subagent added "an `absent` row has no gap row" and the `source` and `check` citation fields. | subagent, accepted with additions |

## Audit

| Round | Verdict | Score | Problems | Outcome |
|---|---|---|---|---|
| 1 | DISAPPROVE | 6 | Let's Go natures were `present` by silence while held items were `not-in-sources`. The gap-row titles claimed absence. The Champions stat formula had no gap row. | Fixed. Every row now cites its generation base check, side games follow ticket 004's rule 5, the gap rows were retitled as unsourced mechanic states, and the stat formula is marked as mod code, not a gap. |
| 2 | DISAPPROVE | 7 | No gap row covered abilities and hidden abilities in Legends: Arceus, Z-A and Mega Dimension. | Fixed. Ticket 001's row was retitled to cover both. |
| 3 | DISAPPROVE | 6 | Let's Go held items as `not-in-sources` seemed to contradict ticket 004's "absent". | Rebutted. The answer now says that 004's "absent" means the value is not shipped, which is `not-in-sources` here. |
| 4 | APPROVE | 8 | Two minor problems. | Both declined, see below. |

Seats: Claude 8, Gemini skipped, GPT skipped.

### Minor problems declined

- The Let's Go mod might show held items absent, as it does for abilities. Declined because the answer already says the build task confirms each citation, and a row moves to `absent` once a source is found.
- The breeding gap row lists Colosseum and XD with no evidence either way. Declined because gap rows are `reported` until the final gap report checks them.

## Left to sibling tickets

- Model what exists in each game: which types exist in each group, and the presence of abilities, natures and items as entities.
- Choose which fields carry history: the type chart per group, the field-to-mechanic mapping, and any key for gender, breeding or EV yield if those fields become history fields.
