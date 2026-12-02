---
type: prototype
blocked_by: [005-presence-per-game, 010-storage-and-schema-version]
claimed_by: wfm-all-generations-master-1796244066
assets: []
---

# Prototype asking the client about a game

## Question

What does asking for a record "as of" a game look like: a per-call option, a scoped client, or something else? How do list filters work for old values? `formes.get` silently ignores an unknown option today, so asking for Gen 1 returns modern data. That must not survive.

Inputs from batch 3: [Decide how evolutions work per game](./008-evolution-history.md) leaves the call shape of the per-game evolution lookup to this ticket. [Decide how wild held items ship](./009-wild-held-items.md) leaves how a client asks what a forme holds in a game, and any item-to-formes index.

Inputs from batch 4: [Choose the storage layout for history](./010-storage-and-schema-version.md) leaves call shapes, list filters as of a game, and any per-group index. [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) requires the client to narrow `ShadowMove` and `ShadowType` and to surface unsourced keys.
