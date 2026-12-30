# Decision report: Ship random-battle sets

## Decisions made while building

All by the agent, in auto mode. The shapes come from [ticket 024 of the decision map](../../restore-omitted-data/tickets/024-random-battle-shape.md).

| Question | Options | Choice |
| --- | --- | --- |
| Source read | the tier adapter, a second one | the tier adapter, so both come from one commit; each set file keeps its own last-change date |
| What `randomBattles` returns for Draft Factory | the index, the whole file | the whole file, joined from the parts, so every kind has one shape |
| Index shape | part numbers, `{first, count}` per part | `parts: [{first, count}]`, numbered from 1 in order |
| Kind inside `unmatched` | the file's kind, the name's type | the name's type (`move`, `item`) |
| Test fixture | only the tier files, both | both, at the same Showdown commit; the gzip grows from 293 to 900 KB |
| Draft part numbers in the release's ID diff | count them, skip them | skip them: the number of parts can change between releases |

## Council

Seat: `claude` (opus, ran as `claude-opus-5-6`). `gemini` was skipped (1% of its 5-hour quota left) and `gpt` was skipped (17 Copilot credits left).

- Round 1: approved (8), no blocking problem.
- Fixed all three minor problems: part numbers counted as removed IDs; the `CompetitiveNamespace` API comment had moved; a battle-only forme with several source formes would have shipped unreported.

## Minor problems declined

None.

## Not checked

- No full data build from fresh sources. A build over the fixtures with Showdown's live `3d04c821` passed: 31 files, the largest 658 KB, about 600 KiB compressed, only `mysteria` unmatched.
- The full test suite ran before the last fix (1,950 pass, 12 skip, 1 fail from a helper name in the new test, since fixed and re-run alone). After the last fix, the release and random-battle tests, type check and `docs:check` ran.
