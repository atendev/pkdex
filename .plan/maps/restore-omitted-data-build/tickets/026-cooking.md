---
type: task
blocked_by: [002-loading-and-limits, 005-contests-berries, 007-missing-items]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship cooking data

## Question

`data/cooking/` and `dex.cooking`, with the pret corrections, and the shared second-source text check that later tickets reuse.

Implements: [How cooking data and the missing Z-A items ship](../../restore-omitted-data/tickets/027-cooking-data-shape.md). Read their Answers. Do not reopen them.

## Tests

- The third donut star is 350; PKHeX's donut Berry table is a build check.
- Each Serebii chance row adds to 100, give or take rounding.
- Text that fails the second source is left out and listed.

## Done when

- [ ] Every food file in ticket 027 ships and its build conditions hold.
- [ ] Tests above, type check and `bun run docs:check` pass
