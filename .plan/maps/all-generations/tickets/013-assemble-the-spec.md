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
