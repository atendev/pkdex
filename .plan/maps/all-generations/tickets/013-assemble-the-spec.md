---
type: task
blocked_by: [004-source-authority-and-conflicts, 007-history-fields, 008-evolution-history, 009-wild-held-items, 010-storage-and-schema-version, 011-client-api-for-games, 012-validation-and-release-checks, 016-shadow-moves-and-type]
claimed_by: wfm-all-generations-master-1796249526
assets: []
---

# Assemble the generations spec

## Question

Write `spec.md` for this map from the resolved tickets, each section citing them. Surface contradictions as new tickets instead of settling them in the spec. Then split the build into `task` tickets on this map in dependency order, and add every one of them to the `blocked_by` of [Write the final gap report](./014-final-gap-report.md).

Inputs from batch 5: [Prototype asking the client about a game](./011-client-api-for-games.md) and [Decide validation and release checks for history](./012-validation-and-release-checks.md) ran in parallel, so the validation answer does not cover what the client answer asks for. Add to the spec: `indexes/version-groups/` and `indexes/item-holders.json` in spec 13.2, the loss of the plain dex's per-group options, and three more checks (one held item coverage status per group, no `unsourced` entry for a field the types do not mark optional, and a size report for the per-group index). [Build the game view and strict options](./018-game-view-and-strict-options.md) already exists, so do not create it again.

## Handoff

Branch `t3/generations-spec-013-h1` (from `f51af3e`), fixes at `909c1f1` plus this commit. Not pushed.

Done:
- Spec draft, Appendix A, tickets 019-035.
- Reread spec against ticket answers 004, 005, 006 (first 8000 chars), 008, 009, 010, 011 and its report, 012, 016, 017. Gaps fixed. Not reread: 003, 007, rest of 006.
- Audit round 1 (single-mode, claude haiku): DISAPPROVE 6. Four rounds left; next is round 2.

Open, in order:
1. blocking: `gen9legends` learnsets. Spec section 2 says read for presence only; 004 rule 2 says learnsets PokeAPI only but its sources bullet lists learnsets. Auditor wants it surfaced, not settled: add grilling ticket 036, spec 15 and 14 entries, `blocked_by` on 025 and 014.
2. blocking: section 4.2 states part and shape readings that 15.1 calls open. Quote them as 017's side of ticket 019.
3. blocking: end of 12.2, gap-row gate. Rebut: 012 Answer, "Excluded", names "A gate that matches unsourced entries to `gaps.md`", and "The build never reads `.plan/`". Consider making it ruling 13.
4. minor: section 1 cites only the map. Fix.
5. minor: Handoff section in ticket. Rebut: runner requires it; resolution commit deletes it.
Also unfixed: 9.1 should say weather and status keys join the not-shipped list (017).

Then: council round 2 (diff `git diff 046c629`), report `assets/013-assemble-the-spec-report.md` (unslop), `## Answer`, Timing close (slug `all-generations`, ticket 013), delete this section, commit, push, PR against `wayfinder/all-generations-master`, link it. Report DONE with Surfaced list (019 onward). Do not edit `map.md`.

Read first: `spec.md` sections 2, 4.2, 12.2, 14, 15.
