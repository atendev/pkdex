# Learnsets and machines: decision report

Ticket 030. Branch `t3/learnsets-and-machines-030`. Audit: council single-mode (Claude seat only), APPROVE at round 2, claude 8, gemini not run, gpt not run. One minor problem rebutted, none declined.

## What shipped

- `scripts/build/learnsets.ts` builds one learnset per forme from PokeAPI rows across 27 version groups, with PokeAPI method names. `machine` is not stored on records. `machines.json` holds `{versionGroup: {move: machineItem}}`.
- Owned and borrowed learnsets run through `revertsTo` and `changesFrom`, flattened to owning formes, with marked copies and `borrowedFrom`. 200 formes borrow. The marked copies add 2,055,067 minified bytes.
- The old `E`/`R`/`D` decode and the supplement learnset merge are deleted. `LearnsetFileSchema` uses `z.partialRecord` for methods.
- `scripts/build/learnsetCrossCheck.ts` is the report-only @pkmn Gen 9 cross-check. It compared 810 formes, allowlisted 54 deltas and found 0 new. The report goes to `.cache/reports/learnset-cross-check.md`.
- Errors in the validator: machine join, two machines for one (group, move), mega-row mismatch, owned-and-borrowed, borrowed copy not equal to the union, merged rows, pointer cycles.
- Tests: 314 pass, `tsc` clean. Golden file `tests/golden/learnsets.json` holds a TM learn and a mega.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | How does `machines.json` have 28 groups when the learnsets have 27? | Trim machines to learn groups; keep all | Keep all. The 3 machine-only groups are `the-teal-mask`, `the-indigo-disk` and `mega-dimension`: PokeAPI has TM rows for these DLC groups but no learn rows. The 2 learn-only groups are `champions` and `legends-arceus`, which have no machines. The spec never requires the sets to match, and the join only looks up pairs that occur on `machine` records. | main thread |
| 2 | How to match @pkmn `9L1` against PokeAPI? | Plain compare; treat as `reminder` | Treat `9L1` as a `reminder` row when PokeAPI lists the move as `reminder` and has no own `level-up` 1 row. 286 entries normalised. Without it the report fills with false deltas. Settled; not reopened. | implementer |
| 3 | How are the 15 battle-only formes whose PokeAPI rows differ from the revert target kept? | Silent drop; allowlist by forme; allowlist by forme and group | Exceptions keyed `<forme>:<versionGroup>` in `exceptions/learnset-battle-only-rows.json`. Anything not listed is a build error. | implementer |
| 4 | What does the mega-row match compare? | move, method, level; full record | Full record: also `order` and `enhancementLevel`. Round 1 found the first version let an order-only difference pass and drop the forme's rows. | council seat, fixed by implementer |
| 5 | Is the borrowed-copy check wrong for a target that is itself a pointer? | Use `effective` learnsets; keep `kept` rows | Keep. `owners()` flattens every pointer to an owning forme, so `borrowedFrom` names owners only (spec 7.4). Rebutted. | main thread |
| 6 | What happens to @pkmn move ids with no pkdex move? | Drop silently; count | Counted in a report finding with the first ten ids. None in the current data. | council seat, fixed by implementer |
| 7 | How do `*Findings` outputs reach the gate? | Per-step wiring; one rule in `stubValidate` | One rule: any output named `xFindings` that is an array joins the findings. Tested in `tests/pipeline/build.test.ts`. | implementer |

## Merge notes

- Ticket 044 (`t3/types-natures-checks-044`) already fixes the stale-exception bug, where `build.ts` loaded its own exception sets. This branch does not fix it again. Its learnset exceptions load through `loadExceptions` in `steps.ts`, the same loader 044 puts under one shared session. Until 044 merges, stale learnset exception entries print as stale. After it merges they are correct.
- This branch edits `scripts/pipeline/steps.ts`, `sources.ts`, `rawTypes.ts` and `build.ts` too, as do tickets 031, 033 and 045. Expect small conflicts in `steps.ts` (`species-formes` now outputs `formesBase`) and `OUTPUT_FILES`.
- The branch was cut from `9b22ccf`, which sits on `2cca9dd`. It does not include `41a0e60`, a plan-only commit.
- A full build needs the natures and types seeds from 044, so only `--only learnsets` was run. No rebuilt data is committed.

## Not run

Gemini and GPT seats: not run (single mode). CI: skipped by the master's instruction.
