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

## Answer

The user decided this in an interview on 2026-12-02. The missing marker used here is set by [Settle which fields a view may be missing](./020-view-missing-fields.md) in the same interview.

### Decision

- **Hidden ability slot.** In a game without hidden abilities, `abilities.H` holds a missing marker and the normal abilities stay. Gyarados in ruby-sapphire reads `{"0":"intimidate","H":{"missing":"did-not-exist","note":"..."}}`. Only formes that have a hidden ability in the snapshot get the marker. A forme with none leaves `H` out.
- **Values and keys scopes.** A governor with values or keys scope never turns the whole value into a missing one. Shadow moves keep `type: "shadow"` at the top level. Older type charts simply lack entries such as Fairy, as [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md) already settled.
- **Unknown presence governor.** If a presence governor ever reads `unknown`, the build fails and a human decides. No case exists today. Fling and Natural Gift have `introducedIn` 4, so in Colosseum and XD they read `future`, which wins over unknown coverage.

### Reason

A literal reading of the null rule would erase the normal abilities in Gens 3 and 4 and the type of every Shadow move, and both are real values. An `unknown` governor has no case today, so no default reading is needed.

### Excluded

- A missing whole `abilities` value in Gens 3 and 4.
- Dropping the `H` key without a marker on a forme that has a hidden ability.
- A missing Shadow move `type` at the top level.
- A default reading of an `unknown` governor as present or as absent.

### Supersedes

- [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md), part scope: "that part is missing from the value (the H key of `abilities`)". The key now holds a marker on a forme with a hidden ability.
- [Decide validation and release checks for history](./012-validation-and-release-checks.md), conflict 5, the null rule. "At least one governor absent" covers whole-field governors only. A part governor marks only its part. Shape, values and keys governors never make a value missing.
