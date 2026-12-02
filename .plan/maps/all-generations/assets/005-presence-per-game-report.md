# Decision report: Model what exists in each game

Ticket: [Model what exists in each game](../tickets/005-presence-per-game.md). Run in auto mode. The main thread wrote each question, its options and a recommendation. A grilling subagent on sonnet answered over two rounds. The council ran in single mode: only the Claude seat sat, on haiku, and the Gemini and GPT seats were skipped.

## Evidence gathered by the main thread

- `@pkmn/data` per-generation counts: Gen 1 has 151 species, 165 moves, 0 abilities and 9 items. Gen 9 has 876, 685, 310 and 249. Gen 8 has Bulbasaur and no Charizard-Mega-X. Gen 9 has no Pursuit.
- In the `@pkmn` Gen 9 dex, species are tagged Past 454, Future 49, the Z-A megas, and LGPE 2. Moves are tagged Past 207, Gigantamax 33, LGPE 13 and Unobtainable 12. Items are tagged Past 284, Future 45 and Unobtainable 3. `@pkmn` holds only items that matter in battle.
- PokeAPI `itemgameindex` is per generation. The number of items with an index runs from 130 in Gen 1 to 2125 in Gen 9.
- The Gen 2 items PokeAPI lacks already ship with IDs from `crosswalk/item-pkmn-only.json`.
- The Gen 8 roster in `@pkmn/data` includes the DLC species: Calyrex, Kubfu, Urshifu, Glastrier and Regieleki.

## Decisions

All 20 were recommended by the main thread and accepted by the grilling subagent. Where the subagent amended one, the amendment is noted.

| # | Question | Options | Choice |
|---|---|---|---|
| 1 | What "present" means | usable in the group's games per the kind's source; in the regional dex; any source row | Usable in the group's games, transfer-only included. Dex membership is a separate relation. |
| 2 | Status vocabulary | boolean; four stored statuses; sourced present/absent with derived `future` and coverage-based `unknown` | The third. The subagent changed unobtainable from a status to a mark (see 13). |
| 3 | Not yet vs cut | by generation; by release order; no split | By generation, from the entity's own `introducedIn`. "Cut" and "never added" are one status, `absent`. The build fails when an entity is present before its `introducedIn`. The subagent added that formes use their own `introducedIn`. |
| 4 | Unknown | coverage per (kind, group); a flag on each entity; treat as absent | Coverage per (kind, group). Partial scope makes the entities outside it unknown. Each unknown cell is a gaps.md row. |
| 5 | Item text proxy | not presence; presence; presence with granularity | Not presence |
| 6 | Groups with no sub-mod, and DLC groups | sub-mod, else the generation value, DLC groups take the base game's roster; DLC roster = its dex; base = pre-DLC roster | The first. `gen8dlc1` is a patch state and is not used. |
| 7 | Source per kind | `@pkmn`, with PokeAPI game index for PokeAPI-only items and conflicts through the 004 gate; union; PokeAPI for all items | The first |
| 8 | `availability` | keep with an exact check; replace; remove | Keep, with the exact check |
| 9 | Old-only IDs | the existing rule; IDs with a generation in them; a legacy namespace | The existing rule. IDs never change. A collision fails the build. |
| 10 | Shadow moves and type | ship them, with a new ticket for their shape; keep dropping them; decide the shape here | Ship, with a new ticket |
| 11 | Formes, species, appearances | per forme, species derived, appearances none; both stored; appearances inherit | Per forme. Species presence is derived at read time. Appearances are a gap. |
| 12 | Other kinds | types and natures derived from `introducedIn`; store every kind | Derived. Side-game-only types go to the Shadow ticket. |
| 13 | Unobtainable shape | a mark on a present entity; a third status | A mark |
| 14 | Known differences inside a generation (Platinum formes in Diamond-Pearl) | generation value plus gaps; whole cell unknown; generation value plus a PokeAPI learnset check and `exceptions/presence-unknown.json` | The third. The subagent added that formes with no learnset rows go to gaps. |
| 15 | `availability` check exceptions | exact; with a list | Exact. The subagent asked that the `Gigantamax` to `past` mapping be stated. |
| 16 | Exceptions files | conflicts in `history-conflicts.json` and unknowns in `presence-unknown.json`; one file; a separate conflicts file | The first |
| 17 | Stored shape | leave to the storage ticket; decide here | Leave it |
| 18 | Colosseum and XD moves | the Gen 3 set plus Shadow moves; `not-in-sources` except Shadow moves | The subagent accepted the first. Audit round 2 changed it to the second, because no source lists the games' moves. |
| 19 | Moves with no learner | presence independent of learnsets; present only with a learner | Independent |
| 20 | No `introducedIn` | never `future`; `unknown` | Never `future` |

## Audit

| Round | Verdict | Score | Problems and outcome |
|---|---|---|---|
| 1 | DISAPPROVE | 5 | 1. Missing gap rows: rebutted, gaps.md:25-26 already hold them from ticket 001. 2. DLC entities absent from their DLC group: fixed with the Gen 8 roster evidence. 3. Colosseum and XD moves had no source: fixed by citing ticket 004's base-value rule and the reason it applies. 4. Source attribution: fixed, with `gen9legends` cited from ticket 004 and the `@pkmn/mods` and `@pkmn/sim` mods named. 5. The `availability` check could meet a presence-unknown entry: fixed, the learnset check never runs on reference groups. 6. An unverified item count: fixed, the count is gone. |

| 2 | DISAPPROVE | 6 | 1. The Colosseum and XD move inference had no coverage value: fixed, the moves other than Shadow moves are now `not-in-sources` with a gap row. 2. Gap row 25 named species only: fixed, it now says species and forme presence. |
| 3 | APPROVE | 8 | Two minor problems, both declined. |

Minor problems declined:

- "It counts as present everywhere" was called ambiguous. Declined: it is wording, and the sentence follows the unobtainable mark, so it refers to the mark.
- gaps.md lists upstream `gen3colosseum`, which ticket 004 does not allow. Declined: that column records what was checked, not what is used.

## Surfaced

- Decide the shape of Shadow moves and the Shadow type, a grilling ticket. It covers the record shape, the type chart and the Shadow type's group list. Blocked by this ticket.

## Gates skipped

- The commit gate question, by the master's brief: commit every time.
- CI, by the master's brief.
- `blast-radius` and `why`: this ticket fixes the model only, and storage and the client are left to their own tickets.
