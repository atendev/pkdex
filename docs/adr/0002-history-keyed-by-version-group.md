# History is keyed by version group, and each group resolves on its own

Supersedes the generation-overlay consequence of [ADR 0001](./0001-species-and-forme-split.md).

pkdex keeps a value's history per version group, side games and DLC groups included. The unit is (entity, version group), never (entity, generation) or (entity, game). Learnsets, encounters, Pokédexes, machines and sprites already ship per version group, and values do change inside a generation. Hypnosis accuracy in Diamond/Pearl and six move values in Let's Go are confirmed by a disassembly or by the `gen7letsgo` mod. The game tables PKHeX extracts also show Legends: Z-A changes (Meditite's and Medicham's Attack, Growth's type) that no source pkdex uses supplies; they are gaps. A generation key cannot express any of these.

Most sources give a value only per generation. Such a generation value applies to every version group whose `generation` is that generation, as PokeAPI assigns it. A version group's value is resolved by itself: the `@pkmn` value for its generation, then any difference a source gives for that group, then that group's mods. No group inherits from another, so a side game is neither before nor after a mainline group. PokeAPI's version group order is only used inside the PokeAPI difference step and for display.

Each generation has one reference group, the group whose values that generation's `@pkmn` data describes: Yellow, Crystal, FireRed-LeafGreen, HeartGold-SoulSilver, Black 2-White 2, Omega Ruby-Alpha Sapphire, Ultra Sun-Ultra Moon, Sword-Shield and Scarlet-Violet. PokeAPI's version-group rows are read as differences from it. A reference group's own value is the base. An entity absent from the reference group still takes the generation's `@pkmn` value, as Empoleon does in Brilliant Diamond-Shining Pearl.

A patched game has one value: its final patch. Earlier patch states, which Showdown's `gen9predlc` and `gen9dlc1` mods describe, are not modelled. A DLC group is a version group of its own, not a patch state.

The snapshot stays as it is: the resolved values of scarlet-violet, the Gen 9 reference group, in its final patch. An entity absent from scarlet-violet keeps its last `@pkmn` Gen 9 values. The values of any other version group that differ from the snapshot form that entity's version group overlay there. Each overlay field replaces the whole value. Where an overlay is stored, and whether it is stored as a difference or in full, is a storage decision.

A version group holds a value only for an entity present in it. This ADR assumes a presence rule and does not define one.

## Considered options

- Keep generation overlays and add version-group exceptions beneath them. Rejected: two keys for one concept, and every per-game dataset already uses version groups.
- Key by game. Rejected: games in a version group share data by definition.
- Order the groups and let each inherit the previous group's value. Rejected: Colosseum would inherit from FireRed-LeafGreen and Champions from Legends: Z-A, which no source supports.
- Let side games and DLC groups inherit from a parent mainline group. Rejected: it invents parent links no source states. This is about values. A learnset query for a DLC group does read the group it expands (`expansionOf`), because the games hold one learnset table for both.
- Map patch states onto groups (scarlet-violet as pre-DLC, The Teal Mask as the first DLC patch). Rejected: patches change the base game in place, so scarlet-violet would carry values the game no longer has. Earlier patch states are not modelled.

## Consequences

- No field may encode a version group or a generation. A history field is replaced as a whole value in an overlay. `introducedIn` and the `generation` of a version group or event distribution are facts about the entity, not history.
- A generation value broadcast to a group is not proof that the game agrees. Each (field, version group) records a value granularity: `version-group` when a source specific to that group has at least one row or override for the field there, else `generation`. It says how the value was sourced, not that it was checked. Under this rule Legends: Arceus move PP reads `generation`, because PokeAPI has no rows for that group. Known wrong broadcast values are listed as gaps.
- The cost: about 32 version groups to resolve instead of 9 generations, and broadcast values that can be wrong for side games and DLC groups (Legends: Arceus PP, the Z-A splits). The granularity marker and the gap list make that visible. Storage size is the storage decision's problem.
- The snapshot, `availability` and every shipped record keep their meaning.
