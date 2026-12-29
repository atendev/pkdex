---
type: task
blocked_by: [003-descriptions]
assets: [../assets/007-missing-items-report.md]
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T04:38:00Z
---

# Add the missing Arceus and Z-A items

## Question

Records for the 90 Legends: Arceus items and 43 recipes that lack one, and the 43 Z-A and Mega Dimension items (32 missing names).

Implements: [Places, encounters and prices to add](../../restore-omitted-data/tickets/012-places-encounters-prices.md), [How cooking data and the missing Z-A items ship](../../restore-omitted-data/tickets/027-cooking-data-shape.md). Read their Answers. Do not reopen them.

## Tests

- Each new item has a `category` from a checked-in table and `introducedIn`.
- Seed of Mastery is one record for both games.
- Each plush level is its own item.

## Done when

- [x] Every item number in the Arceus and Z-A lists resolves to a record or has a listed reason.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

135 Legends: Arceus items and recipes and 42 Legends: Z-A and Mega Dimension items ship from `tables/added-items.json`, with the new fields `level`, `plushEffect` and `hpRestored`. Seed of Mastery and Dire Hit stay one record each; the thrown Snowball of Legends: Arceus is its own item, `snowball-hisui`. Strange Ball stays unmapped as unreleased, and the 33 Hyper Berry numbers ship with the berry data. Z-A presence is not sourced and reads unknown. Excluded: Arceus descriptions and prices. Report: [report](../assets/007-missing-items-report.md).
