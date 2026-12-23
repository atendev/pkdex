# Decision report: ticket 166, Shadow Rush's Colosseum history

Audit: APPROVE at round 3 (claude 8 at round 2, gemini 10 at round 3; gpt skipped, Copilot credits 17). Round 1: claude 6 DISAPPROVE, gemini 8 APPROVE.

The shape came from ticket 153 ([its report](./153-shadow-move-colosseum-history-report.md)). "Main" is the implementing thread.

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | One or both Bulbapedia pages missing: are the effect texts still marked? | mark them; leave PokeAPI's | mark them, since the text is wrong for Colosseum either way | main (first thread) |
| 2 | Almar's has no Shadow Rush row | pass; fail | fail. The first thread let it pass; ticket 153 asks the rows to agree | gemini and claude, round 1 |
| 3 | Where the Shadow history fields are declared | `@history` tags on `ShadowMove`, key limited by the record schema; a separate list | tags and schema | main (first thread) |
| 4 | A string cast in the granularity loop | keep; type the move records | added an `AnyMove` type and typed the records with it | main, deslop |
| 5 | Is `hpCut` missing from `OVERLAY_ONLY_PLACES.ShadowMove`? | add it; leave | leave. The snapshot type already allows the marker there; a test now runs the fallback through the overlay and marker checks | claude round 1, rebutted |
| 6 | Is the missing-page warning dropped? | | no. `scripts/checks/gate.ts` collects every output ending in `Findings` | claude round 1, rebutted |
| 7 | Can an absent XD row pass? | | no. The page check against the XD table fails first; a test asserts it | gemini round 1, rebutted |
| 8 | ADR 0005 still listed Rush's power as a kept conflict | leave; correct | corrected | main |

Skipped gates: user interview and commit question (the master's overrides), unslop on this report, CI (the master runs it).

Declined minor problem: `almars` is optional in `buildShadowMoves`, so a caller that passes both pages and no Almar's list now throws (claude, round 2). The one production caller, the `moves` step in `scripts/pipeline/steps.ts`, always passes it.
