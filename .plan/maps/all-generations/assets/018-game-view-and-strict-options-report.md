# Decision report: Build the game view and strict options

Branch `t3/game-view-strict-options-auto-mode`, against `wayfinder/all-generations-master`. Gates used: this runner's council audit; the master merges and runs CI.

## Audit

Round 1 of 5, full three-seat council: APPROVE. claude 8, gemini 8, gpt 9. No blocking problem and no problem raised by two seats.

Checks on the final code: `bun test --timeout 30000 tests` 1105 pass, 11 skip, 0 fail; typecheck, `release fingerprint --check` and `docs:check` pass. On a full offline data build, `tests/client` was 122/122 and all 32 group views and 53 game views answered without a throw.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| What `versionGroup.games` holds on a game view | all the group's games, or only the view's | the view's: `[game]` | first implementer |
| When a species is `unobtainable` (spec silent) | any forme, or every present forme | every present forme | implementer |
| Which presence keys view filters accept | none, or `presence` and `unobtainable` | both | implementer |
| Lists over `unknown` forme and move rows, whose index rows have no `introducedIn` | change the build, or read the records | read the records, 32 at a time | implementer |
| `bySource` on a view | unfiltered, or presence applied | keeps present and unknown IDs | implementer |
| `formes.appearance` on a view | unfiltered, or presence applied | takes its forme's presence, with a stub when absent or future | implementer |
| Sprites of an absent or future subject | stored sprites, or none | `undefined` or `[]` | implementer |
| `locationAreas.get` on a view | all encounters, or the view's games | the view's games | implementer |
| Calls with no stated as-of rule: pokedexes (with `forSpecies`), locations, `locationAreas` list and `bySource`, games, versionGroups, generations, learnMethods, `formes.species`, meta, `isId`, `clearCache` | invent a rule, or pass through | pass through unchanged; surfaced as a ticket | implementer, main thread |
| `at` on a view | nest views, or leave it off | left off | implementer |
| `heldItems` where coverage is `present` but the view's games have no row | omit, or `[]` | `[]`; still omitted when the forme has no `heldItems` at all | implementer |
| How to type view fields | every non-head field `T \| Missing`, or only where a marker can occur | only where it can, with a test that compares view types to overlay schemas | implementer |
| `MoveRow.pp` and `flags` on the plain dex | leave typed as values, or add `Missing` | add it; Shadow index rows already held markers | implementer |
| `isMissing()` narrowing | `Missing`, or `Readonly<Missing>` | `Readonly<Missing>`, so it works on frozen records | implementer |
| The 011 prototype's `unsourced` list and loose fields | keep, or drop | dropped; ticket 020 supersedes them | implementer |

## Declined minor problems

1. `heldItems` marker when a view's games mix `absent` and `not-in-sources` (claude). No version group mixes them: the only `absent` games are the six Gen 1 games, and their groups hold nothing else.
2. Natures share `typeStanding`, which reads `lastGeneration` (claude). Natures have no such field, so the check does nothing.
3. `speciesStanding` does not read each forme's `introducedIn` (gemini). It would need a species whose own formes are all absent while a later forme is `unknown`; partial rosters list the base forme as unknown too. Not checked against every roster.
4. `heldItems` is `[]` for some formes and omitted for others (gemini). This follows the stored record, where the field is optional.

## Process notes

The ticket was built across two threads. This thread handed each remaining item to a sonnet subagent. One subagent added tests with a heredoc and one `sed -i` line instead of Edit. One docs subagent attempt died on an API 529 before changing anything and was rerun.
