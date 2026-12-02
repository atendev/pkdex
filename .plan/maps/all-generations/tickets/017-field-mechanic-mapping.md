---
type: grilling
blocked_by: [006-missing-mechanics, 007-history-fields]
claimed_by: wfm-all-generations-master-1796244066
assets: [017-field-mechanic-mapping-report.md]
---

# Map history fields to the mechanics that govern them

## Question

[Represent mechanics that did not exist yet](./006-missing-mechanics.md) and [Choose which fields carry history](./007-history-fields.md) ran in parallel and each left this to the other. Map every history field to the mechanic that governs it, or to none. For `eggGroups` and `evYield`, which now carry history, add a mechanic key with cited rows or say how their value reads where no source shows the mechanic, Gens 1 and 2 included. Say the same for any other history field in a group without its mechanic that neither answer covers, such as Fairy before Gen 6, Z-moves and Max Moves outside their generations. Check whether the type chart per group is fully settled by `damageTaken` carrying history.

## Answer

Decided in auto mode. The main thread asked one round of ten questions, a grilling subagent on `sonnet` accepted every recommendation with some tightening, and a council audit checked the result. The [decision report](../assets/017-field-mechanic-mapping-report.md) records each decision. The term Governor is in `CONTEXT.md`, and Mechanic, Mechanic state and Unsourced field are updated there.

### How a governor reads

Each history field has zero or more governors: a mechanics key from [Represent mechanics that did not exist yet](./006-missing-mechanics.md), or the presence of one named entity from [Model what exists in each game](./005-presence-per-game.md). A governor covers the whole field or one part of it.

- **Whole field.** Governor `absent` (or the named entity absent) means the resolved value is `null`. Governor `not-in-sources` means the field is unsourced for every present entity of that kind in the group.
- **Part.** Governor `absent` means that part is missing from the value (the H key of `abilities`).
- **Shape.** `specialStat: combined` and `moveCategory: by-type` change how the value reads, as 006 set, and never make it `null`.

006's rule 1 ("`null` exactly when the governing mechanic is absent") is checked on the resolved value of each entity. [Choose the storage layout for history](./010-storage-and-schema-version.md) may derive those nulls and group-wide unsourced entries from the mechanics record instead of writing one per entity.

Each history field carries an `@mechanic` TSDoc tag beside `@history`, naming its governors and their scope (field, part or shape), or `none`. The build reads the tags, as it reads `@history`, and checks the table below against them. A history field without the tag fails the build.

### The mapping

| Record | Field | Governor | Scope |
|---|---|---|---|
| Forme | `abilities` | `abilities` / `hiddenAbilities` | field / the H key |
| Forme | `hiddenAbilityUnreleased` | `hiddenAbilities` | field |
| Forme | `baseStats` | `specialStat` | shape |
| Forme | `evYield` | `effortYield` (new) | field |
| Forme | `types` | presence of each named type | values |
| Species | `eggGroups` | `breeding` (new) | field |
| Move | `category` | `moveCategory` | shape |
| Move | `type` | presence of the named type | values |
| Type | `damageTaken` | presence of each attacking type | keys |
| Item | `fling` | presence of the move Fling | field |
| Item | `naturalGift` | presence of the move Natural Gift; its `type` by type presence | field |
| Move | `power`, `accuracy`, `pp`, `priority`, `target`, `critRatio`, `flags`, `effect`, `shortEffect`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko` | none | |
| Ability | `effect`, `shortEffect`, `flags` | none (with `abilities` absent, no ability is present, by 006's rule 6) | |
| Item | `effect`, `shortEffect`, `price` | none (`price` with no PokeAPI row is unsourced, as 007 set) | |

Move `flags` stay the raw `@pkmn` flags of each generation. A flag that names a later feature, such as `bite` before Strong Jaw, is not stripped, because that would need a curated flag table. The schema reference says so. It is not a gap.

### Two new mechanics keys

The closed list grows from six keys to eight. Like the others, each has one cited row per version group.

- **`breeding`** (`present | absent | not-in-sources`). `absent` for red-blue, yellow, red-green-japan and blue-japan. The check runs both ways, as 006's H-slot check does. In Gen 1, no species has an egg learn source in `@pkmn` (0 of 151) and PokeAPI has 0 egg-method rows across the Gen 1 groups (out of 8,280 learn rows in red-blue and yellow). Every Gen 2 and later mainline generation has some (Gen 2: 105 of 251 species in `@pkmn`, 478 PokeAPI rows in gold-silver). This is an inference from learn data, not a source's statement that Gen 1 lacks breeding. It is the same kind of evidence 006 accepted for H slots and Gen 1 held items: a complete dataset in two sources with none of the mechanic's records, against a nonzero count wherever the mechanic exists. `not-in-sources` for Colosseum, XD, Let's Go, Legends: Arceus, Legends: Z-A and Mega Dimension, the games the breeding gap row names. `present` elsewhere. `eggGroups` is `null` in Gen 1, which strips `@pkmn`'s leaked Gen 1 egg groups, and is unsourced where the row is `not-in-sources`. Gen 1 leaves the breeding gap row.
- **`effortYield`** (`present | not-in-sources`). No source shows that a game lacks effort yield, so the key has no `absent` state. `not-in-sources` for the six Gen 1 and 2 groups and for Let's Go, Legends: Arceus, Legends: Z-A and Mega Dimension, the games the EV gap row names. `present` elsewhere, cited by the yield PokeAPI resolves for that generation. A `pokemonstatpast` row holds a stat's value up to and including its `generation_id`, back to that stat's next earlier row. The 27 rows with nonzero effort carry `generation_id` 3, 5, 6, 7 or 8, so a Gen 4 group takes a forme's Gen 5 row where one exists, and Gen 9 and every forme without a row take the current `pokemonstats` yield. The check confirms that this resolution gives a nonzero yield for some forme in every `present` group. PokeAPI's 151 Gen 1 `special` rows with effort 0 are not read as a yield. `evYield` is unsourced where the row is `not-in-sources`, so the snapshot's yield never silently applies to Gens 1 and 2.

Gender and hatch cycles get no key, since both stay current-only.

### Fields governed by presence

- **Types.** Every type a history value names (forme `types`, move `type`, `naturalGift.type`) and every `damageTaken` key must be present in that group. Otherwise the build fails. `damageTaken` keys are exactly the attacking types present in the group. This covers Fairy before Gen 6 and Dark and Steel in Gen 1 with no mechanic key, and strips the Fairy key that `Dex.forGen(3|4|5)` leaks into every type's `damageTaken`. The build asserts that Gen 1 and 2 charts lack the keys of absent types.
- **`fling` and `naturalGift`.** An item's `fling` is `null` in a group where the move Fling is absent, and `naturalGift` is `null` where Natural Gift is absent. Presence comes from 005's output, never from the item data. This strips `@pkmn`'s `fling` values in Gens 1 to 3 (5, 46 and 93 items) and its `naturalGift` values in Gens 2, 3, 8 and 9 (10, 42, 53 and 53 items). **The snapshot's `naturalGift` becomes `null`**, because Natural Gift is absent in scarlet-violet. The values that ship sit in the Gen 4 to 7 overlays, where `@pkmn` gives `naturalGift` on 64, 64, 67 and 55 items.
- **Leak rule.** 006's leak rule gains a third explanation: a stripped `@pkmn` value may be explained by a mechanics row, a simulator-devices row, or the absence of the entity a governor names.

### Curse and the `???` type

Both sources agree that Curse is `???`-type in Gens 2 to 4 (`@pkmn/data`, and PokeAPI `movechange` `unknown` before black-white). pkdex gains one type record: name `???`, ID `unknown` by the ID rule (`???` gives an empty ID, so the PokeAPI name applies), present in Gens 2 to 4 per `@pkmn/data` and absent elsewhere. It is never an attacking key in any `damageTaken`. Its own `damageTaken` is neutral to every attacking type present. `@pkmn`'s empty `{}` is listed in the simulator-devices table with that normalisation. Curse's type in Gens 2 to 4 is `unknown`. Bide's Gen 1 `???` still ships as Normal, per 004. PokeAPI's `shadow` type stays dropped and belongs to [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md). The schema reference notes that this type ID `unknown` is unrelated to the presence state `unknown`.

### Gimmicks

No mechanics key for Mega Evolution, Z-Moves, Dynamax or Terastal. Their moves, items and formes exist per group through presence. `gimmick`, `zMove`, `maxMove`, `zCrystal` and `gmaxForme` stay current-only. Being current-only, they hold the same value in every group and never read `null`. The schema reference says they describe the move under its gimmick and apply only in groups where that gimmick's moves are present. Elsewhere a reader ignores them, as the gimmick's own records are absent there. A gimmick key would repeat presence and need a check that the two agree.

### The type chart

The type chart per group is settled for attacking-by-defending multipliers by four things. Type presence fixes the set of types. `damageTaken` history holds the values, with keys filtered to the attacking types present. The `???` record covers Curse. PokeAPI's six `typeefficacypast` rows cover the Gen 1 changes (Poison and Bug super effective on each other, Ghost on Psychic 0x, Ice on Fire 1x) and Steel's Gen 2 to 5 resistance to Ghost and Dark. `@pkmn/data` already agrees with all six: Gen 1 gives 2, 2, 0 and 1 where Gen 2 gives 1, 0.5, 2 and 0.5, and Gen 5 gives Steel 0.5 from Ghost and Dark where Gen 6 gives 1. The build repeats this comparison at the reference groups as 004's conflict check. Out of the chart: the Shadow type (ticket 016); `@pkmn`'s weather and status keys (`par`, `brn`, `powder`, `prankster` and the like), which pkdex drops on purpose and the spec's not-shipped list names; and Tera, Stellar as an attacker, inverse battles and ability effects, which are not chart data.

### Changes made

- `CONTEXT.md`: new term Governor. Mechanic lists eight mechanics, Mechanic state covers the two new keys, and Unsourced field covers a `not-in-sources` governor.
- [gaps.md](../assets/gaps.md): the breeding row drops Gen 1, now a cited `absent`. The EV yield row now names the `effortYield` rows that use it.

### Excluded

A mapping kept only in the spec, with no tag. `hiddenAbilityUnreleased` left missing instead of `null`. `breeding` `not-in-sources` for Gen 1, and listing `eggGroups` or `evYield` as unsourced with no key. PokeAPI's current EV yield applied to Gens 1 and 2. Keeping `naturalGift` where Natural Gift is absent. Bide-style normalisation of Curse to Normal, and the ID `typeless`. Gimmick keys. A field for type-based status immunities. A curated table that strips move flags.

Timing: wall 11m, active 11m, user 0s, wait 0s, blocked 0s | grill 7m, implement 52s, audit 2m (2 rounds) | tools 44 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 145k | cost $3.06 opus-5-5 + $0.02 haiku-5-5 + $0.08 sonnet-5-5
