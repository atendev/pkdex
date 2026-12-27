---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/139-materials-in-legends-arceus-presence-report.md, ../assets/157-arceus-bag-list-item-presence-report.md]
---

# Read the rest of PKHeX's Legends: Arceus bag list into item presence

## Question

[Mark the 26 Hisuian drop materials present in Legends: Arceus](./139-materials-in-legends-arceus-presence.md) read only the 26 materials from PKHeX's bag list (`ItemStorage8LA.cs`, numbers only), so every other item reads `unknown` there. Read the rest of the list, mark those items `present`, and report what still cannot be shown.

## Answer

The build reads the `General`, `Recipe` and `Key` arrays of PKHeX's `ItemStorage8LA.cs` (286 numbers, at the pinned commit) and joins them to pkdex ids through `tables/pkhex-arceus-items.json`. 149 items read `present` in `legends-arceus`, the 26 drop materials among them, and the 26 ticket-139 presence exceptions are removed.

Cannot be shown:

- Every item off the lists reads `unknown`. Nothing shows the lists hold every item, so no item is `absent`.
- Strange Ball is also on the file's `Unreleased` list, so it stays `unknown`.
- 136 listed numbers have no pkdex item record (43 recipes; key items, charms, balms, remedies, cakes and verses among the rest).

The 5 `presence:22-no-learnset-row` errors happen on the base commit `359bee1` too, with identical messages. They come from a source cache seeded with the trimmed test fixtures (16,324 learnset rows), which `scripts/pipeline/fixtureSources.ts` filters in the fixture build. A build against live sources was not completed: Bulbapedia answered 503.

[Decision report](../assets/157-arceus-bag-list-item-presence-report.md)

Timing: wall 1h01m, active 59m, user 25s, wait 1m, blocked 0s | setup 54m, audit 2m (4 rounds), fix 3m | tools 133 (6 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 199k | cost $3.33 sonnet-5-6 + $0.03 haiku-5-5
