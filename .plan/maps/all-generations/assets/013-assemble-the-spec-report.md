# Decision report for "Assemble the generations spec"

The council ran in single mode with the Claude seat on `haiku`. It approved in round 4 with a score of 8. The Gemini and GPT seats were skipped. The ticket ran over three threads. The first drafted the spec and the build tickets, the second reread the spec against most ticket answers and ran audit round 1, and this one fixed the findings and ran rounds 2 to 4.

## Decisions

| Question | Options | Choice | Who | Audit |
|---|---|---|---|---|
| How to split the build | A few large tasks, or one task per data area in dependency order | Tasks 022 to 035 plus the existing 015 and 018, in the order of spec section 14 | main thread | stood |
| What to do with the null rule against governor scopes | Rule in the spec, or open a ticket | Ticket 019. Section 4.2 presents the scope table and quotes as the mapping ticket's side | main thread. Section 4.2 changed after a round 1 blocking finding | fixed |
| Unsourced values in required view fields | Rule in the spec, or open a ticket | Ticket 020 | main thread | stood |
| Presence of the `???` type | Rule in the spec, or open a ticket | Ticket 021 | main thread | stood |
| Z-A learnsets. Source authority names learnsets among the uses of `gen9legends` and also rules learnsets PokeAPI only | Say in the spec that the mod is read for presence only, or open a ticket | Ticket 036. It blocks presence rosters | council seat in round 1, main thread wrote it | fixed |
| Gap row check. The mechanics ticket fails the build on a missing gap row. The validation ticket adopts the check list that holds this rule and also excludes such a gate | Record the exclusion as ruling 13, or open a ticket | Ticket 037. It blocks the mechanics table. Ruling 13 was tried first, and the seat kept listing it in rounds 2 and 3 | council seat, main thread | fixed |
| Conflicts the validation ticket already settled | Reopen them, or copy its rulings | Section 12.2 copies them as rulings 1 to 12 | main thread | stood |
| Scope section citations | Cite the map only, or add the tickets behind each line | Added tickets 004, 006 and 012 | council seat in round 1 | fixed |
| Weather and status keys in the type chart | Leave them as "stripped", or list them as not shipped | Section 9.1 lists them as not shipped on purpose, as the mapping ticket asks | main thread | stood |
| The per group index size, 228 KB | Call it measured, or estimated | Estimated. The client report computes it from measured field sizes with every row differing | council seat in round 2 | fixed |
| The `## Handoff` section in the ticket | Remove before audit, or at resolution | At resolution, as the runner requires | main thread | rebutted, dropped by the seat |

## Audit rounds

| Round | Verdict | Findings |
|---|---|---|
| 1 | disapprove, 6 | Three blocking: Z-A learnsets, section 4.2 scopes, the gap row gate. Two minor: section 1 citations, the handoff section |
| 2 | approve, 8 | Two minor: the 228 KB wording, ruling 13 |
| 3 | approve, 8 | One minor: ruling 13 still settled a conflict inside the spec |
| 4 | approve, 8 | Two minor, both declined |

## Declined minor findings

- Round 4 could not verify the quotes from tickets 006 and 012 and the check list, because those files were outside its diff. Declined because the main thread read each quoted passage from the files before writing it.
- Round 4 noted that ticket 037 is a grilling ticket in the final gap report's `blocked_by`, which the ticket asked for build tasks. Declined because the final report checks the finished build, which needs the contradiction settled. Tickets 019, 020, 021 and 036 are listed the same way.

## Limits of this run

- The second thread did not reread the answers of ticket 003, ticket 007 or the part of ticket 006 after its first 8,000 characters against the finished spec. This thread read only the passages its fixes needed.
- A script in this thread cut spec sections 12.3 to 12.6 by mistake. The shell guard held the restore command, the user approved it, and the sections came back from the last commit before any new commit.

## Gates

The runner's commit gate was replaced by the master's rule to commit every time. CI was skipped on the master's instruction. The Jev audit ran in the parent session.
