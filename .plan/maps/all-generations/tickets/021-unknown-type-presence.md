---
type: grilling
blocked_by: [013-assemble-the-spec]
claimed_by:
assets: []
---

# Settle presence of the ??? type

## Question

[Model what exists in each game](./005-presence-per-game.md) derives type presence from `introducedIn` on, [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) calls the Shadow type the one exception, and [Prototype asking the client about a game](./011-client-api-for-games.md) follows both. [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md) makes the `???` type (ID `unknown`) present only in Gens 2 to 4.

Settle how its presence is derived or stored, in the build and the client. Settle also which values its top-level record holds, since scarlet-violet and `@pkmn` Gen 9 lack it.
