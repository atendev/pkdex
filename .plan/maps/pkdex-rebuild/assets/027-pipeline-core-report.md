# Pipeline core: decision report

Ticket 027, pipeline core. Branch `t3/pkdex-027-pipeline-core`, built from the earlier `wip` branch at `9672dad`. Audit: single-mode council (Claude seat, haiku), two rounds, APPROVE at 8/10. The gemini and gpt seats did not run.

## What landed

- `scripts/index.ts` runs four stages: fetch, transform (step-graph runner), validate (stub gate), write. `--phase` and the `build:p1..p4` scripts are gone.
- `scripts/pipeline/` holds the GraphQL wrapper, the source cache, the runner, the exceptions loader, the staged writer, the lockfile check, the manifests, the report and the CLI parser.
- Existing build steps run in memory and read named inputs. The Erratic and gimmighoul-coins typo fixes landed (`scripts/build/pokemon.ts`, `src/types/evolution.ts`).
- `manifests/source-manifest.json` is committed from the real fetch. The build manifest is not committed, because it hashes `data/` files this ticket does not regenerate.
- 70 new tests in `tests/pipeline/` cover the wrapper, cache, runner, writer, exceptions, lockfile, CLI and `runBuild`.

## Evidence

- Two offline builds from the `.cache/sources/` cache (44 files) wrote 13 files each. `diff -r` shows the data and both manifests identical.
- Entity counts of that build match the committed `data/` for all 12 collections.
- `bun test`: 144 pass, 1 fail. The failure is `learnsets > getAllLearnsets - filter by generation`, which also fails on the base branch.
- `tsc --noEmit`: only the baseline errors (two `EggGroup` errors in `supplement.ts`, missing `bun:test` types).
- `data/` was never written. It still carries the old "Erattic" value until the next real build.

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | The item-sprites step returns `{}`, which fails the "output is empty" gate. | Drop it from `OUTPUT_FILES`; exempt it from the empty check. | Exempt it through `EMPTY_ALLOWED` in `steps.ts`. The spec deletes `item-sprites.json` later, and an exemption keeps the file list stable until then. | Implementer |
| 2 | Keep the Bulbapedia evolution step and the Showdown, pokesprite and pokepaste sprite URLs as stubs? | Carry them through; drop them now. | Drop them. Spec 2.1, line 495 and lines 340 and 1072 require it. `bulbapedia.ts` and `cheerio` stay for the later removal ticket. | Implementer, spec-mandated |
| 3 | Where does the build manifest go during a test build? | Into `manifests/`; beside the output as `<out>.manifests`. | `<out>.manifests` when `--out` is set, so a test build never touches the repo. | Implementer |
| 4 | Commit a build manifest? | Commit one; commit only the source manifest. | Source manifest only. | Implementer |
| 5 | The old test with a 100-row minimum that gets 96. | Fix it; leave it. | Leave it. It fails on the base branch and reads `data/`, which this ticket does not change. | Implementer |
| 6 | Use `git reset --hard` to move onto the handoff commit. | Reset; fast-forward merge. | Fast-forward merge. | Implementer |

## Audit

Round 1 (claude 5, DISAPPROVE) raised three blocking problems and three minor ones.

| Problem | Verdict | Resolution |
| --- | --- | --- |
| gimmighoul-coins fix missing | Rebutted | It is in `src/types/evolution.ts`. The audit diff left out `src/`. |
| Stubs drop today's data | Rebutted | The spec mandates each drop, and the real-build counts match `data/`. |
| A 200 response with GraphQL errors gets cached | Fixed | `requestChecked` in `graphql.ts` parses the body before the cache stores it. A regression test fails without the fix and passes with it. |
| Manifest date is one day ahead of "today" | Declined, minor | The clock is UTC and the ticket was claimed on 2026-12-02. |
| `.gitignore` has no hunk | Declined, minor | `.cache` was already ignored at the base. |
| Exceptions read as stale because no check calls `allows()` | Declined, minor | No check exists until the validation-gate ticket, and no exceptions files exist. |

Round 2 (claude 8, APPROVE) listed two minor problems, both declined. The committed `data/` still has "Erattic" because a real build regenerates it later. The regression test was outside the round 2 diff, so its fail-first claim was checked by hand instead.

Minor problems declined: 5 (3 in round 1, 2 in round 2).

## Skipped gates

- Jev audit: skipped, the parent session ran it.
- CI: not started, per the master's instructions. The master runs CI on the merged batch.
- Commit question to the user: skipped, the master merges.
