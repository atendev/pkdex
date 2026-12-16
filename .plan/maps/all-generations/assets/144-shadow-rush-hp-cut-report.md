# Decision report: ticket 144, Shadow Rush HP cut

Audit: APPROVE at round 2 (claude 8, gemini 9; gpt skipped, Copilot credits 18). Round 1: claude 7, gemini 7, both DISAPPROVE.

| # | Question | Options | Choice | By | Verdict / notes |
|---|---|---|---|---|---|
| 1 | Fill `ShadowMove.hpCut` for Shadow Rush? | (a) fill 1/16 max on the shared record; (b) fill it plus a Colosseum history; (c) read and document, leave the field out | (c). The record is shared by both games with no `history`; its top level is XD's (power 55, no cost), so (a) is wrong for XD, and (b) needs a model change outside this ticket. | implementer | Both seats approved in round 2 |
| 2 | What is the Colosseum value? | Bulbapedia revision 4629696 and Smogon guide | 1/16 of max HP; "rounded down" and the random ±1 are Bulbapedia's only | implementer | Gemini round 1 caught "rounded down" credited to Smogon; fixed |
| 3 | Cross-check against PokeAPI's text | n/a | No cross-check possible: the text names Hyper Mode (Colosseum) beside XD's power 55 and gives no cost | implementer | Gemini round 1 caught the text being called XD's; fixed in docs and research asset |
| 4 | Is the 1/16 cost pinned by a test? | claim yes / claim no | No. The test pins that the page's Colosseum row names a cost and that the record has no `hpCut`, `recoil` or `drain`. The fraction is documented only. | implementer, after claude round 1 (blocking) | Fixed: no pin claimed |
| 5 | Surface a follow-up | none / ticket | Ticket: decide whether Shadow moves carry a Colosseum history (Rush power 90 and the 1/16 cost) | implementer | |

Declined minor problems:
- `hpCut` undefined check would pass if the field did not exist (claude, round 1): rebutted, `src/records.ts:759` defines it and the Shadow End test fills it.
- No `history-conflicts.json` entry for the cost (claude, rounds 1 and 2): declined, nothing compares it; the surfaced ticket owns it.
- Test does not check the 1/16 fraction (claude, round 2): declined, same as decision 4; the fraction is documented only, and a test would need a place in the record that does not exist.

Skipped gates: none beyond the master's overrides (no unslop on this report, no CI, no PR).
