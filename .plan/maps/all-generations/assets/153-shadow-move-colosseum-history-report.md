# Decision report: ticket 153, Shadow moves and a Colosseum history

Audit: APPROVE at round 2 (claude 8, gemini 9; gpt skipped, Copilot credits 17). Round 1: claude 6, gemini 7, both DISAPPROVE, on the effect text (row 10). Gemini also found the one-page-missing gap (row 11), and both asked where Smogon's values were read. All fixed.

Recommendations are the main thread's. "Grilling" is the subagent on `sonnet` that answered for the user.

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Do Shadow moves carry history? | the standard `history` field; document only; a second Rush record; a one-off `colosseum` field | the standard field | grilling accepted |
| 2 | What is the base? | XD at the top level; shared values only, with an overlay per game | XD at the top level, no `xd` key | grilling accepted |
| 3 | Which fields may differ? | `power` and `hpCut`; every field | the two, as a closed list a check holds. Row 10 adds `effect` and `shortEffect` | grilling accepted |
| 4 | Rush's Colosseum power | 90; 55; `no-source` | 90 from Bulbapedia, checked against Almar's. 55 is XD's, so no higher tier is overruled | grilling accepted |
| 5 | Where the cost goes | `hpCut` from Bulbapedia's Shadow Rush page; a table row; `recoil` | `hpCut`, 1/16 of the user's max HP | grilling accepted |
| 6 | Fields no source splits by game | read the top level; `no-source` | read the top level | grilling accepted, except effect text (row 10) |
| 7 | Hyper Mode's crit | document; `critRatio` | document | grilling accepted |
| 8 | The 17 moves Colosseum lacks | own ticket; fix here | own ticket | grilling accepted |
| 9 | Overlay schema | separate for Shadow; `hpCut` on the shared one | separate | grilling accepted |
| 10 | PokeAPI's effect text in Colosseum | no overlay; `no-source` | `no-source` on `effect` and `shortEffect`. Grilling picked the marker in round 1 and accepted no overlay in round 2 on the main thread's argument that the text was only incomplete. Both council seats rejected that: Bulbapedia's 90% chance contradicts the text's one crit stage | council round 1, both seats |
| 11 | A build without the Bulbapedia pages | both fields `no-source`; no overlay; Almar's power | both `no-source` when either page is missing, and the build reports it | grilling accepted and added the report |
| 12 | A history key other than `colosseum` | fail; allow | fail | grilling accepted |
| 13 | Sources that disagree | fail; warn | fail | grilling accepted |
| 14 | Follow-ups | one build task and one presence decision | both, neither blocks the other | grilling accepted |

Also changed: the Shadow move entry in `CONTEXT.md`, which still said PokeAPI is the only source.

Evidence read 2026-12-23: Bulbapedia's Shadow Rush page through its API (revision 4629696, unchanged since ticket 144), and the committed fixtures for the XD table (row 357), Almar's lists, the Shadow move page extract and PokeAPI's Shadow rows. Smogon was not read again: its power 90 is in `exceptions/history-conflicts.json` and ADR 0005 (ticket 105), and its 1/16 cost in `144-shadow-rush-hp-cut-research.md`.

Skipped gates: user interview (auto mode), unslop on this report, CI (the master's overrides).

Declined minor problem: Smogon is named in the comparison table although the build does not read it (claude, round 2). The line under the table says so, and the table lists evidence, not build inputs.
