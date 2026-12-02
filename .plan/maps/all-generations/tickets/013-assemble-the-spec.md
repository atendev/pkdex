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

Branch `t3/generations-spec-auto-mode`, draft at `76afc6c` (`wip:`). Not pushed.

Done:
- `spec.md`: sections 1 to 15, plus Appendix A with the 103 inventory rows spliced in by script.
- Contradiction tickets 019 to 021 (grilling). Build tickets 022 to 035 (task). 018 and 014 `blocked_by` updated. Relative links checked, none broken.

Left, in order:
1. `council-audit` with `single-mode` on this question, map Notes and Decisions, and `git diff 046c629`. Fix, up to five rounds. No round run yet; next is round 1.
2. Worth checking in the audit: spec claims against the tickets (written from ticket answers, never reread); the 006 gap-row check ruling at the end of 12.2 and ruling 12, which are the assembler's reading, not text in 012; whether Z-A learnsets (004 rule 2 against its `gen9legends` bullet) is a fourth contradiction.
3. Decision report `assets/013-assemble-the-spec-report.md`, unslop it.
4. Add `## Answer`, run the Timing close (slug `all-generations`, ticket 013), delete this section, commit, push, PR against `wayfinder/all-generations-master`, link it.
5. Report DONE with the Surfaced list (019 to 035 titles with blockers; 015 and 018 already exist) and a Decisions line. Do not edit `map.md`.

Read first: `.plan/maps/all-generations/spec.md` sections 1 to 15 (lines 1 to about 320; skip the appendix), tickets 019 to 021, `map.md`.
