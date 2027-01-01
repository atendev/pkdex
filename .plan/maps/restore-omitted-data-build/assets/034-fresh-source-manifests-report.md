# Rebuild from fresh sources: decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| What counts as fresh? | `--refresh` over the old cache; start from an empty cache | Empty cache. A run stopped part way, and the second run reused what the first fetched the same day (359 cache hits, 258 fetched). | Agent, auto mode |
| `tables/flavor-text-gaps.json` | Leave the hand update; rewrite it from the build | Rewrote it with `scripts/docs/flavorTextGaps.ts`, as ticket 035 expects, then `docs:regions` | Agent |
| 33 Hyper Berries and `berserk-gene` now listed as having no description | Treat as a loss; accept as the build's answer | Accepted. The build supplies no text for them. The old hand-updated list did not name them. Why it did not was not traced. | Agent |
| Package size | Cut data; leave as is | Left as is: 12.2 MB to download, over the 12 MB warning and under the 15 MB failure line. 116 MB installed. Same as ticket 031 measured. | Agent, ticket 014's order unchanged |

## Checks

- Build: exit 0, report passed, 0 errors, 45 warnings, 18,243 files.
- Pins: no date or revision moved back. The sprite commit is 5 commits ahead of the old one and the Showdown competitive commit 20 ahead. The other repository pins are unchanged.
- The sprite file count rose from 6,616 to 107,990 with the refetched list of ticket 037.
- No record count fell and no data file was removed.
- `bun test tests`: 2315 pass, 1 skip, 0 fail. Type check, `docs:check` and `scripts/smoke-pack.ts` pass.

## Audit

Council round 1: `COUNCIL APPROVE`. Claude (`claude-opus-5-6`) APPROVE, 8. Gemini skipped (weekly quota used up). GPT skipped (`gpt-6.1-sol` is no longer offered; the call failed twice).

| Problem | Status |
| --- | --- |
| The reviewer's own test rerun had not finished, so the test result was not confirmed by it | Rebutted: the saved log of the full run shows 2315 pass, 0 fail, exit 0 |
| The 12.2 MB package is over the warning line and the commit does not say so | Fixed: recorded here and in the run report |
