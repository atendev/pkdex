# Ship trainer battles: decision report

All choices made by the agent (auto mode).

| Question | Options | Choice |
| --- | --- | --- |
| A generation-only game code or heading | every game; narrow by region; list | Narrow by the location's region, else a region word in the page name, else list |
| Two names for one person | keep two; merge on a word subset | Merge |
| Two pages of one named trainer that differ | keep two; merge | Merge; the trainer's own page wins, then a team block, then a location table |
| A table stating fewer conditions or teams | keep; fold into the fuller battle | Fold |
| `multi` for two opponents | always; only where a table says Multi Battle | Only where stated |
| pret values | join here; leave to ticket 023 | Left to 023 |

## Audit

First attempt: five rounds, verdict STOPPED. Rounds 2 to 5 each found real bugs, all fixed. The two round 5 fixes are not re-checked. Seats: claude (opus) rounds 2 to 5, gemini rounds 4 and 5, GPT skipped for quota.

Second attempt, round 1: claude (opus) DISAPPROVE 5, gemini DISAPPROVE 7. Four blocking and five minor problems are open, listed in the ticket.

No build from live sources has run. The tables come from an offline run over saved pages.

## Declined

- Driftveil Charles -2/-4 and Elite Four Caitlin -5/-6 stay separate records: the pages give other game codes, or a different level.
