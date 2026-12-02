---
type: grilling
blocked_by: [013-assemble-the-spec]
claimed_by:
assets: []
---

# Settle the gap row check

## Question

[Represent mechanics that did not exist yet](./006-missing-mechanics.md) sets as validation 3 that the build fails when an `unsourced` entry or a `not-in-sources` row has no matching row in [gaps.md](../assets/gaps.md), and when an `absent` row has one. [Decide validation and release checks for history](./012-validation-and-release-checks.md) calls the [check inventory](../assets/012-check-inventory.md), which holds that rule as row 40, "the list of history checks". The same answer excludes "A gate that matches unsourced entries to `gaps.md`" and says "The build never reads `.plan/`".

Settle these:
- Does any check match `unsourced` entries and `not-in-sources` rows to gap rows, and if so where does it run and what does it read?
- If none does, who keeps the rows, and does the `absent` half of validation 3 stand?
- Row 25 of the inventory also asks for a gap row for every unknown presence cell or entry. Does the same answer cover it?
