---
type: task
blocked_by: [013-assemble-the-spec, 020-view-missing-fields, 021-unknown-type-presence, 031-per-game-evolutions, 032-held-item-coverage, 033-view-indexes]
claimed_by:
assets: []
---

# Build the game view and strict options

## Question

Build the scoped view `await dex.at(group)` and `await dex.at({ game })`, make the plain dex reject unknown options, and remove its per-group selectors, as [Prototype asking the client about a game](./011-client-api-for-games.md) decided and as the spec states it.
