# Decision report: Fix the bump detector for history

Task ticket run in auto mode. No grilling round: the ticket carries the decisions of spec 12.4, 12.5 and [Decide validation and release checks for history](../tickets/012-validation-and-release-checks.md). The work spans two threads, with one handoff after audit round 2.

## Decisions made while building

| Question | Options | Choice and reason | Who |
| --- | --- | --- | --- |
| Which records does the fingerprint cover? | Only `PAGES`-reachable ones; reachable plus any record with a `@source` field | Both. Reach is walked from each `PAGES` root through field types and aliases, and tagged records no page roots (index records) stay covered. | implementer |
| What happens when a reached record cannot resolve? | Skip it; fail | Fail. A record the docs reach must resolve. An unreached record that extends an outside type is still skipped. | implementer |
| Are parents reached only through `extends` entities? | Rebut (their fields merge into children); queue them | Queue them. The rebuttal was rejected by the GPT seat in round 2, and the fix is one line plus a test. The committed fingerprint did not change, since today's reachable parents were already listed. | council (gpt), main thread |
| How is an alias of a primitive rendered? | Replace with `string`; keep the name | `Name<string>`, so swapping one ID type for another still shows as a retype. | implementer |
| Are aliases from `src/generated/` expanded? | Expand; keep the name | Keep the name. Those unions follow the source data, so expanding them would turn data drift into a schema signal. | implementer |
| Which union growth counts as widening? | Any added member; only literal and object variants | Only literal and object variants added to a union of such variants. Adding `null` or a primitive is a retype, so breaking. | implementer |
| How is a gained `Missing` classified? | Widened; retyped | Retyped at any depth, so breaking. `Missing` is never expanded. | spec 12.4, implemented |
| `presence/*.json` folding | Change `pathPattern`; add tests only | Tests only. The existing `pathPattern` and `collectIds` already fold the pattern and read rosters as `presence` IDs. | implementer |
| What does "prepare `history:keys`" cover? | Version-group key check only; also overlay field keys | Version-group key check, wired into the real gate with a failing-input test. Overlay field keys belong to the overlay schemas of a later ticket. | implementer |
| Does the new fingerprint format need a bridge from the old one? | Add one; none | None. `v0.1.0` holds no manifests, so no released fingerprint is compared against the new format. | implementer |
| A build test failed intermittently, also on the base commit `f9cafdf` | Leave it; fix it | Fixed by sorting an unsorted `readdir`. Outside the ticket, disclosed here. | implementer |
| `git reset --hard` onto an earlier commit | Run; skip | The shell guard held it and the user approved it. | user |

## Audit

Council in full mode: Claude (`haiku`), Gemini 4 Neon, GPT through Copilot.

| Round | Result |
| --- | --- |
| 1 | Claude APPROVE 8. Gemini raised a claim about the group list `history:keys` receives. |
| 2 | Gemini APPROVE 9, its claim dropped after a probe showed the real gate hands `history:keys` 32 groups. GPT DISAPPROVE 7: parents reached only through `extends` were missing. |
| 3 | Run after the `extends` fix. GPT APPROVE 9, Gemini APPROVE 10, Claude APPROVE 8 with two minors, declined below. Verdict: APPROVE. |

## Declined minor problems

- `git diff --exit-code api/` does not see untracked files under `api/` (Claude). The step uses the spec's wording, and `api/` holds one tracked file.
- Reached interfaces now throw if they cannot resolve (Claude). Intended.
- The build test fix is outside the ticket (Claude). It unblocked a green suite.
- No test reaches a presence or overlay type from a `PAGES` root other than `Overlay` through a map value type (Claude, round 3). Neither type exists yet and the reach rule is generic.
- No test covers a dropped history group key counting as a patch (Claude, round 3). No code changed for it: the detector reads no history values.

## Checks on the final code

`bun run typecheck` passes. `bun test tests`: 602 pass, 11 skip, 0 fail. `bun run release fingerprint --check` reports the fingerprint current. `bun run docs:check` passes. `bun run api-report` followed by `git diff --exit-code api/` is clean. CI was not run, by instruction.

`bun run build:fixtures` leaves `data/` behind, which makes tests fail and rewrites `src/generated/encounters.ts`. Remove and restore after running it locally.

## Gates

Step 5 commit gate: skipped by instruction, committed without asking. Steps 6 and 7 (CI): skipped, the master runs CI on the merged batch.
