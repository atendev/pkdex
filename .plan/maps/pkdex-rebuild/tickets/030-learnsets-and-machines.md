---
type: task
blocked_by: [029-core-entities, 041-moves-and-abilities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement learnsets and machines

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 7, 13.3 (grouping), 19.2 G1. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the learn record model per version group (27 groups, PokeAPI methods, `machine` attribute from the `machines` table), owned and borrowed learnsets through `revertsTo`/`changesFrom` with marked borrowed copies, egg and event handling, the mega-row rule, the report-only @pkmn Gen 9 cross-check with its allowlist, and `machines.json`. Remove the old `E`/`R`/`D` decode bug along with the old learnset code.

Done: learnsets build per forme, the machine join and mega-row checks are errors in the validator, the cross-check reports, golden records include a TM learn and a mega. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Handoff

Branch `t3/learnsets-and-machines-1` (worktree t3-30735fd3), tip = the `wip:` commit after b384694. Audit round 0, no council yet. Tag `wfm-pkdex-rebuild-030-1796188013`. The prior thread hit its context limit here, so pick up in a fresh thread.

**Done and green** (312 tests pass, `tsc` clean, `--offline --only learnsets` runs in 5 s):
- `scripts/build/learnsets.ts` (compiles), new `scripts/build/learnsetCrossCheck.ts` (loadPkmnGen9, crossCheckLearnsets, staleAllowlist), `learnsets` step wired in `steps.ts` (`species-formes` now outputs `formesBase`; `machines` in OUTPUT_FILES), `build.ts` adds `*Findings` outputs to stubValidate and writes `.cache/reports/learnset-cross-check.md`, old supplement merge deleted.
- Fixed `LearnsetFileSchema` (`z.partialRecord` for methods).
- `exceptions/learnset-battle-only-rows.json` (15 entries, key `forme:vg`), `exceptions/learnset-cross-check.json` (54 entries).
- `tests/build/learnsets.test.ts`, `tests/golden/learnsets.json` (TM learn plus a mega).

**Left, in order:**
1. Add a small test in `tests/pipeline/build.test.ts` that an output named `xFindings` reaches `stubValidate`.
2. Council audit single-mode (Claude seat only; report the other seats as not run). Give it the ticket Question, map Notes and Decisions, the diff `git diff 2cca9dd`, and the facts below.
3. Decision report `.plan/maps/pkdex-rebuild/assets/030-learnsets-and-machines-report.md` (unslop), then the Timing close, delete this Handoff section, write the resolution, commit, push (no force), open a PR against `wayfinder/pkdex-rebuild-master`, link it, return DONE.

**Facts for the report:** 200 formes borrow; marked copies add 2,055,067 minified bytes. 15 battle-only mismatches kept via exceptions (keyed by forme+group, a decision to report). Cross-check compared 810 formes, 54 deltas allowlisted, 286 @pkmn `9L1` normalised to PokeAPI `reminder` (a decision: spec says plain compare). `machines.json` has 28 groups (spec says 27 learn groups; `mega-dimension` etc. come from the machine table, check against learn groups and note). A full build needs natures and types seeds (ticket 044), so only `--only learnsets` was run. Stale exception entries print as stale in build.ts because build.ts loads fresh ExceptionSets (also true of forme-fixed-gender): surface as a ticket. 81 formes appear in the `learnset-gaps` report.
