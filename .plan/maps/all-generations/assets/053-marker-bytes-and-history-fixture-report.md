# Decision report: 053 marker bytes and history fixture

Branch `t3/marker-bytes-history-fixture-h1`. Audit: APPROVE in round 5 (full three-seat council: claude 8, gemini 9, gpt 9). Commit gate: commit only, no merge (child of wayfinder-master, the master merges). Repo rules used: the runner's gates; CI skipped by the master's brief.

## What shipped

- `scripts/pipeline/missingValues.ts`: `collectMissing(data)` and `renderMissingValues`. Total, marker bytes (compact JSON of each marker object), count by code, count per `kind.field` per group (top level first), every value listed (kind, ID, field path, group or top level, code). Wired into `BuildReport.missing` (`report.ts`, `build.ts`). Reports only, nothing gates on it. `markersIn` is now exported from `scripts/checks/history.ts`.
- `tests/history/fixture.ts`: `CI_FIXTURE_GROUPS` (the ten groups of spec 12.5) and `buildHistoryFixture()`, one full fixture build with the real steps and gate.
- `tests/history/ciFixture.test.ts`: ten groups each with a mechanics record, coverage and a roster; the real gate passes; history checks over the written files find nothing; four failing inputs (`history:markers`, `history:keys`, `history:canonical`, `history:order`) through `validate()`; report section present.
- `tests/pipeline/missingValues.test.ts`: exact order, counts, bytes, zero case, keyed-by-name case, rendered section.
- `tests/release/ci.test.ts`: pins the `ci.yml` api-report then `git diff --exit-code api/` step, its order after the declarations build, no live build in any job, preview job on fixtures.
- The api freshness test already existed (`tests/client/api-report.test.ts`).

## Decisions

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | What counts toward "bytes the markers take"? | Pretty-printed file bytes; compact JSON of each marker object | Compact JSON of each marker object, since file formatting varies | implementer |
| 2 | How to count per `kind.field` | Whole path; first path segment | First path segment (`damageTaken`, not `damageTaken.fire`), matching spec "per kind.field" | implementer |
| 3 | Kind of a record | Output name; history kind | History kind via `HISTORY_OUTPUTS`, else the output name | implementer |
| 4 | Where the fixture build lives | New build entry point; test helper over `runBuild` with `FIXTURE_STEPS` | Test helper, no network, no new script | implementer |
| 5 | Scope of the report section | Add `not-in-sources` and mechanics cells and the largest-history-files list; leave to 034 | Leave to 034, per the handoff scope note. gpt and claude each raised the fixture's `xd.formes` and nine-key mechanics assertions as 034 scope; rebutted (they pin fixture coverage, not report cells) and both seats dropped it | main thread, council |
| 6 | Failing inputs through the real gate (gemini blocking, round 1; claude blocking, rounds 2 to 4) | Call `checkHistory`; call `validate()` | `validate()` over the full written outputs with an empty `formResolution` stand-in, filtered to `history:` findings; added a `history:order` case. The full-build gate is the first fixture test | council, main thread |
| 7 | Report-bytes test was `0 === 0` | Drop; floor check | The trimmed fixture holds zero markers (probed), so the test is a floor against the written files plus the by-code sum. Exact nonzero counts and bytes are in `missingValues.test.ts` | gemini, main thread |
| 8 | No live build check scope | Test job only; whole workflow | Whole workflow, `bun run build:fixtures` exempt, `build:fixtures-live` not | gemini, claude, main thread |

## Council rounds

1. gpt 8, claude 8, gemini 7 (one blocking: failing inputs not through the gate). Fixed in 4778217.
2. gpt 9, gemini 9, claude 6 (two blocking, misread test names and a comment). Fixed in 1a5f0a6.
3. gpt 9, gemini 9, claude 6 (blocking: gate helper dropped species and formes). Fixed in ba913e0.
4. gpt 9, gemini 9, claude 7 (blocking: claim that ci.test.ts held one test; it holds four, rebutted with file lines).
5. claude 8 approve. Gate open.

## Declined minor problems (4)

- `baseStats.atk` and the no-null case are untested in `missingValues.test.ts`: `markersIn` is one generic walk, so `abilities.H` and `damageTaken.fire` exercise the same code.
- A record key containing a dot would be miscounted: no record kind or field name contains a dot.
- Report-bytes fixture test is weak at zero (claude, rounds 3 to 5): the trimmed fixture has no markers. Nonzero pins live in `missingValues.test.ts`.
- The `bun test tests` title claims the fixture build runs under it (claude, round 5): `tests/history` is under `tests/`.

## Checks

878 tests pass, 11 skip, 0 fail. `tsc --noEmit` clean. `release fingerprint --check` current (no record shapes changed). `bun run build:fixtures` ran, wrote 10996 files; `data/` moved out of the tree, `src/generated/encounters.ts` unchanged.

## Surfaced

- The trimmed CI fixture holds zero markers. The report's missing-values section is covered by unit tests with markers, and by the fixture at zero. A later ticket that adds markers to the fixture should tighten `ciFixture.test.ts` from a floor to an equality.
