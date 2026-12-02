---
type: task
blocked_by: [004-source-authority-and-conflicts, 007-history-fields, 008-evolution-history, 009-wild-held-items, 010-storage-and-schema-version, 011-client-api-for-games, 012-validation-and-release-checks, 016-shadow-moves-and-type]
claimed_by: wfm-all-generations-master-1796249526
assets: [spec.md, assets/013-assemble-the-spec-report.md]
---

# Assemble the generations spec

## Question

Write `spec.md` for this map from the resolved tickets, each section citing them. Surface contradictions as new tickets instead of settling them in the spec. Then split the build into `task` tickets on this map in dependency order, and add every one of them to the `blocked_by` of [Write the final gap report](./014-final-gap-report.md).

Inputs from batch 5: [Prototype asking the client about a game](./011-client-api-for-games.md) and [Decide validation and release checks for history](./012-validation-and-release-checks.md) ran in parallel, so the validation answer does not cover what the client answer asks for. Add to the spec: `indexes/version-groups/` and `indexes/item-holders.json` in spec 13.2, the loss of the plain dex's per-group options, and three more checks (one held item coverage status per group, no `unsourced` entry for a field the types do not mark optional, and a size report for the per-group index). [Build the game view and strict options](./018-game-view-and-strict-options.md) already exists, so do not create it again.

## Answer

[spec.md](../spec.md) is assembled from the resolved tickets, with the check inventory as Appendix A. It adds what batch 5 left out: `indexes/version-groups/` and `indexes/item-holders.json` in the 13.2 amendments, the loss of the plain dex's per-group options, and the three client checks. The [decision report](../assets/013-assemble-the-spec-report.md) records each decision. A council audit in single mode approved it in round 4 with a score of 8.

### Contradictions, not settled in the spec

[019](./019-null-rule-and-governor-scopes.md) null rule against governor scopes, [020](./020-view-missing-fields.md) which view fields may be missing, [021](./021-unknown-type-presence.md) presence of the `???` type, [036](./036-za-learnset-source.md) the source of Z-A learnsets, [037](./037-gap-row-check.md) the gap row check.

### Build tasks

Tickets 022 to 035, with the existing 015 and 018, in the order of spec section 14. All of them, and 019 to 021, 036 and 037, are in the `blocked_by` of [Write the final gap report](./014-final-gap-report.md).

### Excluded

Settling any of the five contradictions in the spec. Creating a second ticket for the game view, which 018 already covers.

Timing: wall 14m, active 13m, user 30s, wait 0s, blocked 0s | implement 9m, audit 3m (4 rounds) | tools 114 (12 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 154k | cost $4.15 sonnet-5-5 + $0.04 haiku-5-5
