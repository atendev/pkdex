# 055 stale entries fail the build: decision report

Branch `t3/stale-entries-fail-build-h1` (from `t3/stale-entries-fail-build` at `973650e`, one handoff). Auto mode. Full three-seat council, three dispatches.

| Decision | Options | Choice | By |
|---|---|---|---|
| Where the check lives | Inside each step's own check, or one gate check after all others | `checkStaleExceptions` in `scripts/checks/stale.ts`, called last in `validate()`. A check marks an entry used only through `ExceptionSet.allows`, so the stale test must run after every check that can use one. | main thread |
| Which files fail | All exception files, or the three named in the ticket | `STRICT_STALE` lists `history-conflicts`, `presence-unknown`, `evolution-source-errors`. Every other file keeps report-only staleness; `build.ts` skips the strict files in the report-only list so they are not double reported. | main thread |
| Partial runs | Judge a strict file always, or only when its step ran | Judge a file only when the step output that uses it exists (`history`, `presence`, `evolutions`). Without this a partial run calls every entry stale. Found by the claude seat in round 1 (blocking). | council seat, implementer fixed |
| The old step-time stale line | Keep it, or remove it | Removed from `checkConflicts` (`scripts/history/conflicts.ts`), since it ran before other checks could use an entry and would double report. `compare.test.ts` and `sources.test.ts` now add `checkStaleExceptions` after `checkConflicts`. | main thread |
| `evolution-source-errors.json` does not exist yet | Create an empty file, or leave it absent | Absent file means no entries and no finding (tested). Ticket 031 must load it through `loadExceptions` and call `allows` per row; its `evolutions` output then makes the check live. | main thread |
| Fixture builds | Report-only, or enforce | Enforce. `build:fixtures` passes with no stale strict entries. | main thread |
| Tests | One per file at the gate, plus build level | `tests/gate/stale.test.ts` covers each of the three files (stale fails, used passes, partial run judges nothing), the older files stay report-only, an absent file is quiet. `tests/gate/pipeline.test.ts` drives the real `runBuild` for `presence-unknown` (fails when unused, passes when a step calls `allows`). | main thread, gemini round 1 asked for the build-level test |

## Audit

- Round 1: claude 7 DISAPPROVE (blocking: check ran when the owning step did not, fixed in `27dc10a`), gemini 8 APPROVE (minor: no `runBuild` test, fixed), gpt 8 APPROVE.
- Round 2: claude 7 DISAPPROVE, gemini 8 APPROVE, gpt 9 APPROVE. Claude's two blocking problems: step output names not shown to match (rebutted: `scripts/pipeline/steps.ts:238, 385, 407` list `evolutions`, `presence`, `history`) and no test run after the fix (fixed with evidence: 871 pass, 0 fail, `tsc` clean). Gemini raised the same second point as minor.
- Round 3 (claude only, the dissenter): APPROVE 8.

Final scores: claude 8, gemini 8, gpt 9.

Declined minor problems (3):
- gpt round 1: "used" tests call `allows` by hand. The `runBuild` test, the compare and sources tests and the fixture build exercise the real marking.
- claude round 2: plain-object `in` lookup accepts inherited keys. File names are a fixed set and none is an `Object.prototype` key.
- claude round 3: the `runBuild` test covers only `presence-unknown`. The loader session and the gate path are identical for the other files, which have gate-level tests.

## Verification

`bun test tests` 871 pass, 11 skip, 0 fail. `tsc --noEmit` clean. `bun run build:fixtures` passes (`data/` moved out of the repo, `src/generated` unchanged). `release fingerprint --check` current.

## For the master

Ticket 031 (evolution source errors) must load `evolution-source-errors.json` through `loadExceptions` and call `allows` for each row, or its entries read as stale.
