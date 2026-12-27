---
type: research
blocked_by: []
assets: [../assets/021-dropped-items-filter.md, ../assets/021-dropped-items-filter-report.md]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T23:05:47Z
---

# Items the positive-number filter drops

## Question

Berserk Gene is missing from the items. Which other items does the positive-number filter drop, and should they be added?

## Done when

- [x] Every dropped item listed with a keep or add reason

## Answer

The number test (`num > 0` in `scripts/build/items.ts`) drops one official item, Berserk Gene (number 0). Add it to `items` (decided in auto mode).

- **Add** Berserk Gene. It is an official Gold, Silver and Crystal item, and `@pkmn` has its record. Without it, Mewtwo's wild held item row is also missing, though the games never use that data because Mewtwo cannot be met in the wild.
- **Keep out** Crucibellite (-1) and Vile Vial (-2). They are fan-made CAP items, which the CAP test removes anyway. [Which simulator values get fields](./010-simulator-fields.md) already assigns them to `dex.cap.items`, not built yet.

Excluded: no other `@pkmn` item has a number of 0 or less, in the pinned 0.11.2 or in Showdown's current code. Item lists from other sources are not covered, since this filter does not apply to them.

Details and the build steps: [assets/021-dropped-items-filter.md](../assets/021-dropped-items-filter.md).
