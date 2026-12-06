---
type: task
blocked_by: [013-assemble-the-spec, 023-version-group-sources, 042-compare-category-and-target, 037-gap-row-check]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the mechanics table

## Question

Add `tables/mechanics.json` with nine keys for all 32 groups, `scripts/checks/mechanics.ts` with a check behind every cited row, `mechanics` on `version-groups.json`, the version-group docs for it, and any new gap rows. No check matches those rows to `gaps.md` ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 5, and Appendix A section C.

## Handoff

Branch `t3/mechanics-table-auto-mode-3-024`, built from `68f6316` (old worktree held `t3/mechanics-table-auto-mode-2`). Code work is done. Audit rounds used: 2 of 5.

Done:
- Build (`tables/mechanics.json`, `scripts/checks/mechanics.ts`, version group field, docs, API report, fingerprint, CHANGELOG, limitations) as in the earlier handoff, all committed.
- Audit round 1: gpt 10, gemini 8, claude 6 (blocking: check 44 had no failing test). Fixed with proof tests in `7918a1a`; `df271fe` adds a `pastEfforts` test.
- Audit round 2: gpt 10, gemini 9, claude 6 (blocking: checks 51 to 53 untested on the holding side). Fixed in `d9ad51b` and `19e00c5`.
- Gap rows: none new. Rows for check 57 already stand in `assets/gaps.md` (lines 23, 53 to 57, 62).
- `bun test tests/build/mechanics.test.ts` 60 pass, typecheck clean. Full suite was 696 pass, 11 skip, 0 fail before the tests were added.
- Decision report written: `assets/024-mechanics-table-report.md`.

Left, in order:
1. Round 3 of the council on the diff since `7918a1a~1` (tests only: `git diff 7918a1a~1 -- tests`). All three seats re-check, because the fixes are newer than their approvals. Seat bundle for context: save `git diff wayfinder/all-generations-master...HEAD -- . ':!.plan' ':!api' ':!manifests' ':!tests/fixtures'` to a file.
2. Add the round 3 result to the report's Audit section.
3. Timing close, `## Answer`, delete this section, commit, push, return DONE.

Declined minor: gemini check 51 fixture data; claude effort-yields zero-pokemon case.
Read first: `scripts/checks/mechanics.ts`, `tests/build/mechanics.test.ts`, the report.
Do not run `generate` on fixture `data/`. Shell guard holds commit amends: make new commits.
