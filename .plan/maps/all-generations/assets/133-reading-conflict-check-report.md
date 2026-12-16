# Ticket 133: Fail the build on a Serebii and Bulbapedia reading conflict

Branch `t3/ticket-133-reading-conflict-check`. Auto mode, child of the master. A task ticket: no grilling subagent, no research.

## Decisions

| # | Question | Options | Choice | Made by | Audit |
|---|---|---|---|---|---|
| 1 | What is the conflict key? | `move:<id>:effects:legends-arceus`; one key per field | One key per move. The two readings are compared whole (statuses, named fields, read flag), and `effects` fits the key grammar (`FIELD_PATH`), kind `move`, group `legends-arceus`. | main thread | council round 1 |
| 2 | Which disagreements count? | Everything that is not equal; only what `agreeReadings` calls a conflict | `agreeReadings`'s rule: both sources list the move and one reads it while the other cannot, or both read and differ. Two unread, or one source alone, is no conflict (ticket 121's rule is kept). | main thread | council |
| 3 | How does the build fail? | A new check id; the existing `checkConflicts` | Reuse `checkConflicts` over `Comparison`s, so the failure is `history:conflict` with both readings in the message, an entry in `history-conflicts.json` excuses it, and the stale gate fails an entry that excuses nothing. No new gate code. | main thread | council |
| 4 | Does the build write the entry? | Build writes `exceptions/history-conflicts.json`; a person adds it | A person adds it. No check writes a committed exception file, the ticket's "so a person decides the winner" needs a person's reason, and the file's entries need a `reason` the build cannot make. The failure names the exact key. The move stays `no-source` either way, as ticket 121 already does. | main thread | Claude seat flagged it as a stated deviation, not a defect |
| 5 | Where does the check run? | New step; the `moves-history` step | `moves-history` gets an `arceusEffectFindings` output (the gate collects every output ending in `Findings`). It already loads Serebii and Bulbapedia. The Serebii load is now shared by the findings and `buildMoveHistory`. | main thread | council |
| 6 | `arceusReadings().conflicts` (a list of ids) | Keep it and add comparisons; replace it | Replaced by `comparisons`. Its only user was one test, and a second field that holds the same moves would drift. | main thread | council |
| 7 | Ship an entry now? | Ship one; none | None. The live read (ticket 121) has 0 conflicts, and an entry that excuses nothing fails as stale. | main thread | council |

## Evidence

`bun test tests`: 1620 pass, 12 skip, 0 fail. `tsc --noEmit` clean. New tests in `tests/history/arceusEffects.test.ts`: the comparison's shape for a differing pair; one-reads-one-cannot is a comparison; two unread, one source alone and agreement give none; the check fails with the key and both readings in the message; an entry for the key passes it and is used; an entry with no conflict is stale; the entry passes `checkConflictEntries`.

## Minor problems declined

- The build does not write the entry (Claude seat, minor): decision 4; the ticket's done-state is a failing check, an entry in the existing shape, and tests.
- `arceusReadings` runs twice in `moves-history` (Claude seat, minor): one pass over about 1000 moves, no I/O; passing the result into `buildMoveHistory` would change its input type for no gain.
- The Bulbapedia side carries `versionGroup: SEREBII_GROUP` (Claude seat, minor): the key has one version group, `legends-arceus`, and that constant is its existing name.

## Surfaced

None.

## Audit

Council round 1 approved: claude 8, gemini 9 (gpt skipped: Copilot credits 18). Three minor problems declined, listed above.
