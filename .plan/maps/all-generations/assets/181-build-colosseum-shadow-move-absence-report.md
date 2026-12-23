# Decision report: ticket 181, build the Colosseum absence of the 17 Shadow moves

Audit: APPROVE at round 3 (claude 9). The rules come from ticket 167; the choices below were made while building. No question went to the user.

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Which source do the Colosseum and XD `moves` coverage cells name? | keep `pokeapi`; add `xd-code` | add `xd-code`, since its lists now decide | implementer |
| 2 | Where does the Bulbapedia cross-check run? | inside check 31; its own finding, `presence:31-shadow-page` | its own finding, so check 31 reads the lists alone | implementer |
| 3 | Number of the new roster check | | 107, `presence:107-shadow-pokemon` | implementer |
| 4 | What are the "cited presence facts"? | `history-facts.json`; a fixture-build test with its citation | the test. `history-facts.json` accepts history outputs only, not presence | implementer, council accepted |
| 5 | How is "Shadow type stays present" held? | check the record's `introducedIn`; read a Colosseum view | read the view | council (round 1) |
| 6 | Stale counts in the final gap report | leave; correct | corrected both rows | council (round 2) |

Council rounds:

- Round 1 (two seats, `haiku` and Gemini; GPT skipped): `haiku` DISAPPROVE 6. Gemini was cancelled at the handoff and gave no verdict.
- Round 2 (one `sonnet` seat, by the user's decision because Gemini's weekly quota was used up): APPROVE 8, one minor (row 6).
- Round 3 (one `sonnet` seat): APPROVE 9, no problems.

Declined minor problems: none. From round 1, the `extracts['shadow-moves']` key marked "unverified" was rebutted: the `moves` step already reads it.

Verification: typecheck and `docs:check` pass. `bun test tests` gave 1719 pass, 12 skip and 1 fail, the stale API report; it was regenerated and that test then passed on its own. The full suite was not run again after that or after the gap report edit.

Not verified: the full offline build never finished. The copied cache lacked Bulbapedia and Serebii pages, and the live fetch was stopped. Only the CI fixture build ran, so CI on the merged branch is the first full check.
