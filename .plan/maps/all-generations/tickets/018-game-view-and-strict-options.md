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

## Answer

Built. `await dex.at(group)` and `await dex.at({ game })` return a view that reads records as of the group: history overlays, presence with `future`/`absent` stubs, missing markers, per-game evolution status and held items, and `items.heldBy` on dex and view. The plain dex rejects unknown options and has no per-group selectors. View types say `T | Missing` only where a view can hold a marker.

A game view's `versionGroup.games` is `[game]`. A species is `unobtainable` when every present forme is. Pokédexes, locations, games, version groups, generations, learn methods and `formes.species` pass through unchanged, since no as-of rule is stated for them.

Excluded: no build change. Formes and moves index rows carry no `introducedIn`, so lists read records for `unknown` rows.

Decisions and declined audit problems: [report](../assets/018-game-view-and-strict-options-report.md).

Timing: wall 1h06m, active 1h05m, user 0s, wait 1m, blocked 0s | setup 49s, implement 50m, audit 12m (1 round), gate 2m | tools 323 (213 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 148k | cost $6.94 sonnet-5-5 + $0.01 haiku-5-5
