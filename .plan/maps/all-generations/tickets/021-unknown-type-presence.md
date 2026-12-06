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

## Answer

The user decided this in an interview on 2026-12-02.

### Decision

- **Presence.** The type record gets a last generation field. `???` has `lastGeneration: 4`. With `introducedIn` 2, it is present in Gens 2 to 4. One generic rule serves the build and the client: a type is present from `introducedIn` through `lastGeneration` where that is set. Before it the type reads `future`, and after it `absent`.
- **Top-level record.** Name `???`, `introducedIn` 2, `sourceIds` `pokeapi` `"unknown"`. Its `damageTaken` is neutral to all 18 `@pkmn` attacking types. The Gen 2 to 4 overlays rewrite the smaller chart.

### Reason

A stored last generation gives the build and the client the same rule, with no special case for one ID. The record needs top-level values although scarlet-violet and `@pkmn` Gen 9 lack the type.

### Excluded

- A special case for the ID `unknown` in the build and the client.
- Presence rosters for types.
- A top-level record without a chart.

### Supersedes

- [Model what exists in each game](./005-presence-per-game.md): "Types and natures are present from their `introducedIn` generation on, derived". A type with `lastGeneration` now ends there.
- [Prototype asking the client about a game](./011-client-api-for-games.md): "types follow `introducedIn`" in the presence order, in the same way. The Shadow type still follows Shadow move presence.
- [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md): "present in Gens 2 to 4 per `@pkmn/data`" is now stored on the record, and the chart's neutral values are named for the top level.
