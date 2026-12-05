---
type: task
blocked_by: [013-assemble-the-spec]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Fix the bump detector for history

## Question

Fix the bump detector blind spots before any history lands: fingerprint every interface reachable from a docs `PAGES` root, expand aliases and literal unions one level, treat a field type that gains `Missing` as retyped and so breaking, diff the API report as a multiset of lines, fold `presence/*.json` into one path pattern with rosters read as `presence` IDs, and prepare `history:keys`. Each fix has a unit test. Add the `api-report` plus `git diff --exit-code api/` step to the docs CI job. Read [spec.md](../spec.md) section 12.4 and 12.5, and [Decide validation and release checks for history](./012-validation-and-release-checks.md).

## Handoff

Branch `t3/bump-detector-history-auto-fix`, work at `0c327d0`. Handed off for context after audit round 2 (next is round 3).

Done: implementation; flaky build test fixed (unsorted `readdir`, failed on `f9cafdf` too). Final state: typecheck, `docs:check`, `api-report` (no diff), `fingerprint --check` pass; suite 601 pass, 11 skip, 0 fail. `build:fixtures` leaves `data/`, which makes tests fail and rewrites `src/generated/encounters.ts`; remove and restore after.

Council: claude 8 APPROVE (r1), gemini 9 APPROVE (r2; its r1 claim dropped after a probe showed the real gate hands `history:keys` 32 groups), gpt 7 DISAPPROVE (r2).

Open (gpt, blocking): `reachableInterfaces` in `scripts/release/diff.ts` omits interfaces reached only through `extends` as entities. Rebuttal (fields merge into children) was rejected.

Left, in order:
1. Likely fix: also queue the local `extends` parents, add a test, check `fingerprint --check`.
2. Round 3 on changed hunks: gpt, plus claude and gemini re-confirm.
3. Decision report `assets/022-bump-detector-fixes-report.md`, timing close, `## Answer`, push once, PR against `wayfinder/all-generations-master`, `[skip ci]`.

Declined (claude minors): `git diff --exit-code` misses untracked `api/` files (spec wording, one tracked file); reached interfaces now throw if unresolvable (intended); build test fix is outside the ticket (disclosed).

Decisions to report: `presence/*.json` already folded, only tests added; `src/generated/` aliases not expanded (data drift); primitive aliases render `Name<string>`; widening additive only for literal/object variants; `v0.1.0` holds no manifests. The shell guard held a `git reset --hard` onto `430108f`; user approved.

Read first: this ticket, spec.md 12.4, `scripts/release/diff.ts`, `types.ts`.

Push: earlier rejected, token lacks `workflow` scope. Try once; no workaround.
