# Decision report: Read ability presence through the abilities mechanic

Ticket 093, task, auto mode. Two threads: the first built the work and handed off with 0 audit rounds, this thread ran council round 1 of 5 and recorded the resolution.

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | How does the presence build read the `abilities` mechanic? | a per-group special case; a general rule in `buildGroup` through a new `abilitiesMechanic` input | a general rule: where the group's mechanic is `absent`, every ability verdict is `absent`; cited `exceptions/presence-unknown.json` entries still set their cell first. `scripts/pipeline/steps.ts` reads `mechanicsTable` and passes `abilitiesMechanics(table)` (new in `scripts/checks/mechanics.ts`) to the presence and granularity steps | decided by ticket 091, built by implementer |
| 2 | When is ability presence a group's own source? | any `absent` mechanic; `absent` with source `@pkmn/mods` only | `hasOwnPresenceSource(group, kind, za, abilities?)` returns true for abilities only for `absent` with source `@pkmn/mods`. Gen 1 and 2 (`@pkmn/dex`) and the `not-in-sources` groups stay false | decided by ticket 091, built by implementer |
| 3 | What does Let's Go's abilities coverage cell say? | keep `@pkmn/data`; `sourced` with `@pkmn/mods` | `sourced`, source `@pkmn/mods`, reason cites `mechanics:lets-go-no-ability`. All 233 abilities read `absent` | decided by ticket 091 |
| 4 | What do Legends: Arceus, Z-A and Mega Dimension abilities read? | stay `sourced` on the generation's table; `not-in-sources` | `not-in-sources` in `tables/presence-coverage.json`, so the kind gets no roster key. The eight Champions-only abilities no longer read `absent` from `@pkmn`'s `Future` mark there | decided by ticket 091 |
| 5 | How are spec check 43 and its sibling built? | one check; two | `presence:43-absent-mechanic` (an `absent` mechanic means no ability is present) and `presence:43-unsourced-mechanic` (a `not-in-sources` mechanic means no abilities roster key), both in `scripts/checks/presence.ts` | decided by ticket 091, built by implementer |
| 6 | Does the build touch BDSP? | yes; no | no. Sibling ticket 094 owns BDSP, and the work leaves `scripts/presence/sources.ts` and `tables/presence-coverage.json` edits minimal | decided by ticket 091 |
| 7 | Tests and goldens | fixtures only; fixtures, unit tests and goldens | `tests/presence/fixture.ts` carries the mechanic; new cases in `build.test.ts`, `checks.test.ts` and `rosters.test.ts` (line 86 covers the `hasOwnPresenceSource` branches); `tests/build/presenceCoverage.test.ts` and `tests/golden/presence.json` updated | implementer |
| 8 | Where does the new gap row go? | after row 23 (first draft); at the bottom | at the bottom (line 83), after council gemini minor 1: gap rows are cited by file line (`row 23`, `row 82`), so inserting at line 24 moved the Champions abilities row off 82 | main thread, from a council seat |
| 9 | Does CONTEXT.md need a sentence change? | change; leave | leave: the 091 build list changes none of its sentences, and the BDSP wording ("only `champions` abilities do so") belongs to ticket 094 | main thread |

## Audit

Council, three seats, full mode.

| Round | claude | gemini | gpt |
| --- | --- | --- | --- |
| 1 | APPROVE 8 | APPROVE 8 | APPROVE 10 |

The gate opened in round 1: every seat approved with 8 or more and no seat listed a blocking problem. The local checks were green before the audit: `bun test --timeout 30000 tests` 1185 pass, typecheck, `release fingerprint --check` and `docs:check`.

## Minor problems

- Fixed: gemini 1, the new gap row shifted rows 24 to 82 (decision 8).
- Declined: claude 1, the row says shipped formes carry the spec 4.2 `no-source` marker, and the diff does not show it set. The claim is the 091 Answer's own, and no part of this diff creates the marker, so it is not this ticket's to prove.
- Declined: gemini 2, no test that `buildGranularity` marks `presence.abilities` version-group. The predicate is tested directly in `tests/presence/rosters.test.ts:86`, and the granularity change is a one-argument pass-through (`input.abilitiesMechanic[base]`). Only one seat raised it.

## Skipped gates

The Jev audit, unslop on this report, the commit question, CI and any change to `map.md` were skipped as the brief says. The master merges.
