---
type: research
blocked_by: []
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T22:19:42Z
---

# Measure places, raids, shops, pickups and trainers

## Question

How many rows, how much page coverage and what compressed size do the records chosen in ticket 012 add? Work through the "To check while building" list in ticket 012.

## Done when

- [x] Row counts, page coverage and compressed size per record kind
- [x] Each item on the checking list is answered or listed as a gap

## Answer

The new records add about 560 KiB compressed without trainers (660 KiB if gift item rows ship too), and trainers add up to about 790 KiB more. These are estimates, roughly ±25%. Rows, page coverage and the checklist are in the [findings](../assets/018-measure-places-shops-trainers.md).

Gaps left open: the Victory Point cost of recruiting and training, the Pokéwalker slot chance (partial), per-game page coverage for shops and trainers, and a few small record kinds that were not counted. The findings list each. (research, auto mode)

Excluded: building any of it, and how it is packaged, which is [ticket 014](./014-package-size.md).
