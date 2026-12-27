# Decision report: Decide whether Mega Dimension serves the Z-A learnsets

Grilling ticket, resolved in auto mode on 2026-12-06. The main thread wrote the questions, options and recommendations. A grilling subagent (Sonnet) answered them over two rounds. Evidence: [findings](./061-mega-dimension-za-learnsets.md), measured against PokeAPI commit `5787c890`.

Gate used: the wayfinder-runner council audit, full three-seat. The master's brief replaced the commit question (commit every time), CI (skipped, master runs it) and the map edit (master adds the Decisions line and the surfaced ticket).

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | Does Mega Dimension serve the Z-A learnsets? | (a) no, 036 stands; (b) read-through at query time; (c) copy rows at build | (b) | main thread recommended, grilling subagent accepted |
| 2 | Mega Dimension only, or every DLC group? | (a) MD plus a ticket for the rest; (b) all five through `DLC_BASE`; (c) MD only | (b): same facts for all five, and presence already copies the base game | main thread, accepted |
| 3 | Where does the read-through apply? | (a) view only; (b) plain calls with an explicit DLC group, so views too; (c) plain calls only | (b); `machines.get` keeps the DLC table | main thread, accepted |
| 4 | What does the result's `versionGroup` say? | (a) the group whose rows answered; (b) the requested group plus a new field; (c) the requested group | (a), documented next to `borrowedFrom` | main thread, accepted with a documentation caveat |
| 5 | Gap row and spec text | (a) drop the row, rewrite spec 6 and 11, note in docs; (b) keep a reworded row | (a) | main thread, accepted |
| 6 | Who builds it? | (a) a new task ticket; (b) fold into the game view ticket | (a) | main thread, accepted |
| 7 | Own DLC rows win, or the build asserts none exist? | (a) assert 0 rows, unconditional read-through; (b) rows win, no assertion | (a): no dead branch, and an upstream split reopens the decision | raised by the grilling subagent, main thread recommended (a), accepted |
| 8 | One mapping list or two? | (a) `version-groups.json` field written from `DLC_BASE`; (b) two lists checked equal | (a) | raised by the grilling subagent, accepted |
| 9 | Guard the TM items? | (a) build check that every DLC machine is in its base game's table; (b) no check | (a), plus a small client test | main thread, accepted |
| 10 | How to record the change against 036 | (a) `### Supersedes` in this answer; (b) edit 036 | (a), noting the scope widened to all five DLC groups | main thread, accepted |
| 11 | Name of the mapping field | (a) leave to the task ticket under `CONTEXT.md`; (b) name it here | (a): avoid "base game", add a glossary entry | main thread, accepted |

The grilling subagent's first answer to question 1 asked for both precedence and an assertion. Question 7 settled that conflict.

## Audit

APPROVE in round 1, full three-seat council: Claude 8, Gemini 8, GPT 9. No blocking problems. Five minor problems, each from one seat, were declined:

- Claude: the link to the surfaced task ticket dangles. Declined: by design, the master creates surfaced tickets.
- Claude: the answer overturns the user's 036 decision in auto mode, and the user should see that. Declined as an answer change. It is named under `### Supersedes`, and this report flags it for the master's batch summary.
- Claude: "Isle of Armor and Crown Tundra have no machines" has no counts in the ticket. Declined: the counts are in the findings table the answer links.
- Gemini: `### Supersedes` should name `CONTEXT.md`'s "resolves like any other version group" rule. Declined: a fixed learnset mapping does not make a DLC group a patch state, and the task ticket edits `CONTEXT.md` anyway.
- Gemini: the findings table leaves three PokeAPI ids blank. Declined: the ids are not used, and the rows are named by slug.

**For the user:** this answer reverses part of the user's own 036 decision (Mega Dimension's empty learnsets and gap row), and widens the decision to all five DLC groups.

## Surfaced ticket

**Serve DLC learnsets from the base game** (task, blocked by none). Ship the DLC-to-group mapping in `version-groups.json`, written from `DLC_BASE`, with a name that follows `CONTEXT.md` and a glossary entry. Resolve it in `src/learnsets.ts` so `learnsets.get` and `moves.learners` with a DLC group read the base game's rows and report that group in `versionGroup`. `machines.get` keeps the DLC table. Add build checks that every DLC group has 0 PokeAPI learnset rows and that every DLC machine (number, item, move) is in its base game's table. Drop the Mega Dimension learnset gap row. Rewrite spec sections 6 and 11, the learnset docs and the `borrowedFrom` docs. Tests: a DLC request returns the base game's records, and a TM record gets the same item through either group.
