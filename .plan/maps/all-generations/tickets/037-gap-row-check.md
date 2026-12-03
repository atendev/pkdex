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

## Answer

The user decided this in an interview on 2026-12-02.

### Decision

- No build gate matches missing values to [gaps.md](../assets/gaps.md).
- The build report lists every missing value. [Write the final gap report](./014-final-gap-report.md) reconciles that list with `gaps.md` by hand.
- Build tickets still add `gaps.md` rows.

### Reason

The build never reads `.plan/`, so a gate has nothing to read. The report gives ticket 014 the full list to reconcile once, against the final build.

### Excluded

- A build check that reads `gaps.md`.
- A copy of the gap rows outside `.plan/` for the build to read.

### Supersedes

- [Represent mechanics that did not exist yet](./006-missing-mechanics.md), validation 3, as a build check. Its other half, that an `absent` row has no gap row, becomes a review item of ticket 014.
- [Decide validation and release checks for history](./012-validation-and-release-checks.md): the gap row requirement in [check inventory](../assets/012-check-inventory.md) rows 24, 25, 34 and 40 is not a build check. The rest of rows 24 and 25 stands.
