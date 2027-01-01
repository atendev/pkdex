# Fix the five golden records: decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Fix the data or the records? | change data; update records | Update the records: every difference was real data the records lacked | agent |
| How to refresh the test sources? | whole `fixtures:trim`; only the needed files and entries | Only what the six records read. The whole re-trim broke three unrelated tests and added about 1 MB | agent |
| The PokeAPI-only encounter test cannot build PKHeX rows | feed it the rows; leave them out of the comparison | Leave them out, keeping the one PokeAPI row | agent |

## Audit

Council approved in round 1. `claude` (opus) 9, `gpt` (GitHub Copilot's default model) 9. `gemini` skipped: weekly quota used up. The listed `gpt-6.1-sol` is no longer offered, and the reply and T3 did not name the model used, so that seat is not confirmed to be GPT.

Declined: the commit message says only the entries the records read were refreshed, but `places-1` and `places-2` went in whole (100 pages each). Not rewriting the commit; the ticket answer states it.

## Things to know

- The build ran with `--offline` on a source cache filled the same day, partly from a sibling worktree's cache.
- For about 20 minutes this build and another worktree's build both read Bulbapedia, so together they exceeded one request every 5 seconds. One request got a 503 earlier. This build was then stopped until the other finished.
- Builds and test runs in parallel hit the shared 16 GB memory limit and were killed. The reruns were done one at a time.
- `tests/client/pack.test.ts` fails (ticket 040).
