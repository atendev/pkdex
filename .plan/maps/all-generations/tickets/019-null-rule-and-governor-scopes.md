---
type: grilling
blocked_by: [013-assemble-the-spec]
claimed_by:
assets: []
---

# Reconcile the null rule with governor scopes

## Question

[Decide validation and release checks for history](./012-validation-and-release-checks.md) says an overlay field is `null` exactly when at least one of its `@mechanic` governors is absent in the group, and a snapshot field exactly when one is absent in scarlet-violet. [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md) gives governors part, shape, values and keys scopes, where only an absent whole-field governor makes a value `null`.

Settle these:
- Read literally, `abilities` is `null` in Gens 3 and 4 because `hiddenAbilities` is absent, though 017 drops only the H key.
- A Shadow move's `type` is governed by the presence of the Shadow type, which is absent in scarlet-violet, yet [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) puts `shadow` at the top level.
- Item `fling` is governed by the presence of the move Fling. [Model what exists in each game](./005-presence-per-game.md) reads Fling as `unknown` in Colosseum and XD. No answer says how an `unknown` presence governor reads.
