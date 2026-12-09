# Decision report: Decide whether Champions reads abilities no present forme has

Ticket 088, grilling, auto mode. Two threads: the first ran grilling rounds 1 and 2 and council rounds 1 and 2 on a `present` draft, then handed off. This thread rewrote the Answer and ran council rounds 3 and 4.

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | How do the Champions abilities no present or unobtainable forme carries read? | `present`, `unknown`, `absent` | `unknown`, through a `partial` champions abilities coverage cell | grilling subagent (round 2), after gemini's round 1 objection |
| 2 | How is the `unknown` set chosen? | 81 or 90 exception entries; a `partial` cell with a carrier scope | `partial` cell, scope follows the forme roster, so ticket 087 and roster updates move it with no entries | grilling subagent (Q7) |
| 3 | Is the carrier scope the carrier rule ticket 086 excluded? | yes; no | no: it only bounds where the ability source is trusted and never sets present or absent | main thread, grilling subagent |
| 4 | Do scarlet-violet (37 uncarried) and sword-shield (24) change too? | `partial` too; stay `sourced` | stay `sourced`: PKHeX `cd20cbed` `Legal.cs` lines 100 and 135 confirm the games' ability ID range (267, 310) | grilling subagent (Q8) |
| 5 | Rule behind 1 and 4 | - | an uncarried present ability reads `present` only where a game-data source confirms the game's ability table | grilling subagent |
| 6 | Can a later mod mark still reach an uncarried ability? | no; yes, by admitting marked abilities to the scope | yes: an ability whose champions mod row sets a non-null `isNonstandard` is in scope and reads through `verdictOf` | main thread, after gemini round 3 blocking problem |
| 7 | Where do cited exception entries sit? | inside the scope; before the scope test | before the scope test, as in every group (`rosters.ts` lines 100 to 104) | main thread, after gemini round 3 minor problem |
| 8 | Change `gaps.md` row 82 now? | now; in the surfaced task | in the surfaced task, because ticket 087 edits the same row in this batch | main thread, on the master's note |
| 9 | Which count does the Answer give? | 81; 90 | both: 81 on this branch's base, 90 after ticket 087 merges (its report: ten formes were the only carriers of nine abilities) | main thread |
| 10 | Other groups whose forme roster is narrower than their ability table | settle here; surface | surface a grilling ticket: Let's Go 108 uncarried (mechanic `absent`), Legends: Arceus 134 (`not-in-sources`), BDSP 14 before ticket 089, Z-A and Mega Dimension not counted | main thread, from a count run this thread |

Evidence checked this thread: a bun script calling `createVerdict` on this branch counted uncarried present abilities per group (0 in Emerald, Platinum, Black 2 White 2, Omega Ruby Alpha Sapphire, Ultra Sun Ultra Moon; 24 sword-shield; 37 scarlet-violet; 81 champions) and confirmed the seven abilities ticket 086 added are all carried.

## Audit

Council, three seats, auto mode (full).

| Round | claude | gemini | gpt |
| --- | --- | --- | --- |
| 1 (present draft) | DISAPPROVE 7 | DISAPPROVE 6 | APPROVE 9 |
| 2 (present draft) | APPROVE 8 | - | - |
| 3 (unknown rewrite) | APPROVE 8 | DISAPPROVE 7 | APPROVE 9 |
| 4 | DISAPPROVE 7 | APPROVE 10 | APPROVE 9 |
| 5 (last) | APPROVE 9 | APPROVE 10 | APPROVE 9 |

Round 4 problems and outcomes:

- claude, blocking: "the scope moves no cell today" lacked evidence on the 13 mod ability rows beyond the seven `null`s. Fixed: Answer line 16 counts the 20 rows (7 `isNonstandard: null`, 13 with no key, 0 non-null), from a bun count on `PKMN_MODS.champions.data.Abilities`, re-run in round 5 with the same result.
- claude, minor: missing key vs `null` not told apart. Fixed in the same sentence.
- claude, minor: "317/81" does not add up to 318. Rebutted: the figure is not in the Answer, and 81 is a subset of the 317; the seat dropped it in round 5.

Round 5 went to all three seats at once, since it was the last round and the line 16 fix came after the gemini and gpt round 4 approvals.

Final verdict: COUNCIL APPROVE, round 5, auto (full): claude 9, gemini 10, gpt 9. Minor problems declined: one (claude round 3, PKHeX citations unverifiable inside the seat's tool limit).

Round 3 problems and outcomes:

- gemini, blocking: "a later absent mark reads through `verdictOf`" was false, since an out-of-scope ability short-circuits to `unknown`. Fixed by decision 6.
- gemini, minor: exception entries described as inside the scope. Fixed by decision 7.
- claude, minor: the PKHeX citations were not verifiable inside the seat's tool limit. Declined: the first thread checked them at the pinned sha, and they bear only on groups this ticket leaves unchanged.
- claude, minor: "317/81" does not add up to 318. Rebutted: 81 is a subset of the 317 the mod reads present; Special Order is the 318th through its cited entry.

## Surfaced

- Read Champions abilities no present forme carries as unknown | task | blocked by this ticket and Make a Champions battle forme read absent when the formes it battles from are absent
- Decide ability presence where the forme roster is narrower than the ability table | grilling | blocked by Read the BDSP mod's ability marks in presence
