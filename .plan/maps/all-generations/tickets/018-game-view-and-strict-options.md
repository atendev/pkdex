---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 021-unknown-type-presence, 031-per-game-evolutions, 032-held-item-coverage, 033-view-indexes, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build the game view and strict options

## Question

Build the scoped view `await dex.at(group)` and `await dex.at({ game })`, make the plain dex reject unknown options, and remove its per-group selectors, as [Prototype asking the client about a game](./011-client-api-for-games.md) decided and as the spec states it. Per [Settle which fields a view may be missing](./020-view-missing-fields.md), a view returns missing markers in place with no `unsourced` list, types them `T | Missing`, gives `heldItems` a marker where coverage is `absent` or `not-in-sources`, and matches a marker only with `{ not }` in a filter. Type presence ends at `lastGeneration` ([Settle presence of the ??? type](./021-unknown-type-presence.md)). Read [spec.md](../spec.md) section 3.1, 6 and 11.

Overlay-only move markers must also be typed `T | Missing` in views, per [Build move history](./027-move-history.md).
