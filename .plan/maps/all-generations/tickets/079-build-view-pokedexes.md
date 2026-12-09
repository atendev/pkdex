---
type: task
blocked_by: [071-view-uncovered-calls]
claimed_by: wfm-all-generations-master-1796781429
assets: [../assets/071-view-uncovered-calls-report.md]
---

# Build the view Pokédex calls

## Question

Build what [Settle how a view answers Pokédex, location and catalog calls](./071-view-uncovered-calls.md) decided: the view Pokédex namespace (typed like the other view lookups, plus `forSpecies`), the build check that fails on a `future` species in a group's own dex, the report line for `absent` entries, unit tests for the DLC, `no-dex` and `not-in-sources` cases, and the spec section 11 and View docs changes.

## Handoff

Branch `t3/view-pokedex-calls-auto-mode-1`, code at `HEAD~1` of this commit. Build is complete; `bun install` needed in a new worktree.

**Done:** view Pokédex namespace, `scripts/checks/pokedex.ts` wired into the gate with `tests/gate/pokedex.test.ts`, spec section 11, README, CHANGELOG, api report. Full build passed: no `pokedex:future-entry`, one `pokedex:absent-entry` line (23 `champions` species). `bun test tests` 1155 pass before the round 1 fixes; client and gate tests, typecheck, docs:check pass after.

**Council** (round 2 used, full seats, gemini on `gemini-4-neon`): round 1 claude 7 DISAPPROVE, gpt 6 DISAPPROVE, gemini 8 APPROVE. Round 2 claude 8 APPROVE, gpt 9 APPROVE.

**Ledger:** fixed: future species kept regional rows in `forSpecies` (claude, gpt, blocking); two test gaps (gemini). Rebutted and dropped by both: `future` tested before group listing (071 line 23; all 45 listed pairs are not future). Declined: empty `formes` reads absent (every species has a base forme); rewritten absent-species test dropped gold-silver presence asserts (round 2 claude; `forSpecies puts national first` covers present species).

**Left, in order:**
1. Round 3: gemini only, re-check hunks of the commit "fix: give a future species no view Pokédex rows" (its two problems fixed by the new asserts).
2. `bun test tests`, decision report, timing close, `## Answer`, delete this section, push, PR if the repo uses them.

**Surface:** plain `pokedexes.forSpecies` doc says `national` first (`src/dex.ts`), but `scripts/build/pokedex.ts` writes dex ID order. The view sorts national first; the plain dex is untouched (task ticket).

**Read first:** this section, ticket 071's `## Answer`.
