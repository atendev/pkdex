---
type: task
blocked_by: []
assets: [../assets/042-hyper-berry-donuts-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T15:37:33Z
---

# Ship Hyper Berry donut values

## Question

The Hyper Berries have donut values but are not items today, so they do not ship. [Ship cooking data](./026-cooking.md) found it.

Implements: [How cooking data and the missing Z-A items ship](../../restore-omitted-data/tickets/027-cooking-data-shape.md). Do not reopen it.

## Done when

- [x] The values ship, or `docs/limitations.md` lists why not.
- [x] Tests, type check and `bun run docs:check` pass

## Answer

The values already ship. The 33 Hyper Berries have been items since [Add the missing Arceus and Z-A items](./007-missing-items.md) and the Berry step attaches `berry.donut` to them; a build of the item step shows all 33 with donut values. No build code changed. [Ship cooking data](./026-cooking.md) was wrong to say they are no items.

- Added a golden record for Hyper Cheri Berry, and corrected the code comment, the changelog and `docs/limitations.md` (donut values are checked against PKHeX, not Bulbapedia alone).
- Excluded: new build code, and an entry in `docs/limitations.md` for values not shipping.

Decisions and the audit: [report](../assets/042-hyper-berry-donuts-report.md).
