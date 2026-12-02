---
type: grilling
blocked_by: [003-history-key-and-vocabulary, 004-source-authority-and-conflicts]
claimed_by: wfm-all-generations-master-1796240009
assets: []
---

# Choose which fields carry history

## Question

List every record field and say whether it carries history, stays current-only, or goes to the gap list. Include effect text per era, with its size and the copyright rules already settled for upstream prose.

Overlap from batch 1: [Define the history key and vocabulary](./003-history-key-and-vocabulary.md) excludes earlier patch states, while [Decide source authority for historical values](./004-source-authority-and-conflicts.md) allows the `gen9predlc` and `gen9dlc1` mods and leaves their shipping to this ticket. Those two ran in parallel. Settle whether the mods are dropped or kept only as conflict evidence, without adding patch states.

## Answer

Decided in auto mode. The main thread asked two rounds of questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. The [decision report](../assets/007-history-fields-report.md) holds every decision, its options and who made it.

### The rule

A field is a history field when at least one allowed source can give it a different value in some version group. Otherwise it is current-only. A current-only field whose value is known or likely to differ by game also gets a row in [gaps.md](../assets/gaps.md). Overlays hold only differences, so a history field that never differs costs nothing.

Each history field carries an `@history` TSDoc tag beside its `@source` tag. The build reads the closed list of history fields from the record types, and the schema reference shows the tag. A field without the tag in an overlay fails the build. A tagged field that no overlay uses does not.

### Field inventory

| Record | History fields | Current-only | Current-only, with a gap row |
|---|---|---|---|
| Forme | `types`, `baseStats`, `abilities`, `evYield`, new `hiddenAbilityUnreleased` | `introducedIn`, `species`, `formeName`, `kind`, `region`, `availability`, `changesFrom`, `revertsTo`, `fixedGender`, `trigger`, `fixedMaxHp`, `learnsetFrom`, `appearances`, `defaultAppearance` | `height`, `weight`, `baseExperience` |
| Species | `eggGroups` | `introducedIn`, `num`, `formes`, `tags`, `category`, `color`, `shape` | `catchRate`, `baseFriendship`, `growthRate`, `genderRatio`, `hatchCycles` (new row) |
| Move | `type`, `category`, `power`, `accuracy`, `pp`, `priority`, `target`, `critRatio`, `flags`, `effect`, `shortEffect`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko` | `num`, `introducedIn`, `availability`, `gimmick`, `zMove`, `maxMove`, `zCrystal`, `gmaxForme` | `name` (new row) |
| Ability | `effect`, `shortEffect`, `flags` | `num`, `introducedIn`, `availability` | `name` (new row) |
| Type | `damageTaken` | `introducedIn` | |
| Nature | | `introducedIn`, `increased`, `decreased` | |
| Item | `effect`, `shortEffect`, `fling`, `naturalGift`, new `price` | `introducedIn`, `availability`, `category`, `attributes`, `type`, `users`, `sprites` | `pocket` (new row), `name` (new row) |
| Pokédex | | `introducedIn`, `region`, `versionGroups`, `isMainSeries`, `entries` (a dex already names its version groups) | |
| Location | | `region`, `areas` | |
| Location area | | `location`, `encounters` (each encounter already names its game) | |
| Game | | `versionGroup`, `encounterCoverage` | |
| Version group | | `generation`, `region`, `versions`, `pokedexes`, `pokedexCoverage` | |
| Generation, learn method | | `id`, `name`, `versionGroups` | |
| Meta | | `schemaVersion`, `dataVersion`, `generatedAt`, `sources`, `counts` | |
| Appearance | | `id`, `name`, `sourceIds` | |

`id` and `sourceIds` on every record are current-only. `name` on Forme, Species, Type and Nature is current-only with no gap row. PokeAPI names carry no version-group key, `@pkmn` keeps the current name in every generation (0 differences for species, types and natures; the only move differences are Hidden Power's simulator type suffix), and the spelling changes this ticket knows of are all move, ability or item names. `name` on Appearance, Pokédex, Location, Location area, Game, Version group, Generation and learn method is current-only with no gap row on the same basis: PokeAPI gives one English name per row, with no version-group key.

**Nested records** take the classification of the field that holds them, and none of their fields is a history field on its own:

- `FormeTrigger` (`items`, `ability`, `move`, `teraType`, `condition`, `partner`) sits in Forme `trigger`: current-only.
- `FormeEvent` (`generation`, `level`, `moves`, `shiny`, `gender`, `nature`, `abilities`, `hiddenAbility`, `ivs`, `perfectIvs`, `ball`) sits in Forme `events`: keyed by its own `generation`.
- `HeldItem` (`item`, `game`, `rarity`) sits in Forme `heldItems`: keyed by its own `game`.
- `Encounter` and `FormeEncounter` (`version`, `forme`, `appearance`, `method`, `conditions`, `minLevel`, `maxLevel`, `rate`, `area`, `location`) sit in Location area `encounters` and the encounter blocks: keyed by their own `version` (a game).
- `Learnset`, `LearnRecord`, `EventLearnRecord`, `MoveLearners` and the encounter blocks are files keyed by version group or game already.
- `EvolutionChain`, `Evolution`, `EvolutionMethod` and `EvolutionEndpoint` belong to [Model how evolutions changed](./008-evolution-history.md).
- `SourceIds`, `SpeciesFile`, `FormeRef`, `SpriteUrl` and `ItemSpriteUrl` are containers or client shapes with no values of their own.

**Keyed elsewhere, not history fields:** learnsets and learn records (machine numbers and tutors included), encounters, Pokédexes, locations, sprites, forme `events` (each names its generation, and `@pkmn` records events per generation only), forme `heldItems` (per game, [Fill wild held items for every game](./009-wild-held-items.md)) and evolutions ([Model how evolutions changed](./008-evolution-history.md)). This settles the map's fog on whether event data gains history: it does not.

Measured in `@pkmn/dex` 0.10.11, Gens 1 to 8 against Gen 9: move power differs for 336 moves, flags 321, PP 153, accuracy 144, type 132, category 127, target 38, priority 37. Species abilities differ in 1,355 cases, base stats 338, types 85, egg groups 44 (the Ralts and Trapinch lines gain a group later). Weight, height, gender ratio and colour differ in none. Items: Natural Gift 171, Fling 3.

### New and changed fields

- **`hiddenAbilityUnreleased`** (Forme, history) is present and `true` only where the hidden ability is unreleased in that group, and absent otherwise, never `false`. It comes from the `unreleasedHidden` flag in `@pkmn/dex` and the mods, as [Decide source authority for historical values](./004-source-authority-and-conflicts.md) set. The `abilities` shape does not change.
- **`price?: { buy?: number; sell: number }`** (Item, history) comes from PokeAPI `itemprice`: 291 rows for 24 items, one row per (item, group), all in Pokédollars, so there is no currency field. `buy` is absent where `purchase_price` is null (the item is not sold), and a `sell` of 0 is kept as 0. The snapshot takes the scarlet-violet row, so the 10 items with no such row (Master Ball and nine Apricorn or Beast balls) have no snapshot price. In a group with no row, the value is absent, never the snapshot's.
- **`eggGroups`** gains history from `@pkmn` per generation. PokeAPI stays the snapshot source, and the two are compared at the reference groups like battle values.

### Reading an overlay

- A history field missing from a group's overlay means the snapshot value applies.
- An object or array value in an overlay is the whole value. A key or element missing from it is missing in that group.
- An overlay may set a field the snapshot lacks. Absent-to-present and present-to-absent both count as a difference, not an error.
- A field whose sources give no value for a present entity in a group (`price`, and whatever [Represent mechanics that did not exist yet](./006-missing-mechanics.md) marks missing) needs an explicit absent marker. It is distinct from an empty object or array, which is a real value. [Choose the storage layout for history](./010-storage-and-schema-version.md) decides its form.
- A PokeAPI `movechange` effect-chance difference replaces the whole `statChanges` or `ailments` value, whichever holds the chance. If the chance could belong to either, the build fails as a history conflict until an exceptions entry says which one.

### Effect text per era

- `effect` and `shortEffect` on moves, abilities and items are history fields fed from `@pkmn` per-generation `desc` and `shortDesc`. Their value granularity is `generation`, so the text repeats across a generation's groups. The schema reference says so, so readers do not infer a patch date.
- **Size:** 311 moves, 107 abilities and 65 items have older text. That is 1,003 distinct older texts of about 317k characters, against about 352k characters of snapshot text. Written as a whole-field overlay into every group of its generation, it is about 1.6 MB raw. Storage may dedupe it.
- **Copyright:** it is upstream prose (MIT) under the rules already settled. Game text is never a source. A text redaction entry keeps its key (entity type, ID, field) and removes the field from the snapshot and from every overlay of that entity. The validator accepts the absence everywhere. NOTICE needs no new wording.
- **PokeAPI effect-change prose** (`abilitychange` 52 rows, `moveeffectchange` 28, about 15k characters, nothing after Black/White) does not ship. `@pkmn` text covers every generation, and a second prose field for the same meaning would make readers choose. Its one unique value, the Emerald and Platinum splits inside a generation, goes on the gap list.

### SV patch-state mods

`gen9predlc`, `gen9dlc1` and `gen8dlc1` are not value sources. The build never applies them, no history conflict check reads them, and no exceptions entry cites them. They describe patch states pkdex does not model, so every comparison with a final-patch group would only flag an expected difference. The Gen 8 Luster Purge and Grassy Glide conflict entries rest on `@pkmn` Gen 8 base data, not on these mods. No value ships from them. `@pkmn/mods` stays a devDependency for the other mods, and the source manifest and NOTICE do not change. This narrows ticket 004's permission for the two Gen 9 mods to none. Whether a patch-state mod's availability list is evidence of presence in a DLC group is left to [Model what exists in each game](./005-presence-per-game.md).

### Left to the parallel tickets

- [Model what exists in each game](./005-presence-per-game.md): presence per group, a check that presence never comes before `introducedIn` (or [Define validation and release checks](./012-validation-and-release-checks.md)), and the patch-state availability question above.
- [Represent mechanics that did not exist yet](./006-missing-mechanics.md): how a history field reads in a group without the mechanic, such as abilities in Gens 1 and 2, hidden slots before Gen 5, EVs before Gen 3, egg groups in Gen 1, Fairy before Gen 6, Z-moves and Max Moves outside their generations, and the physical-special split.
- [Choose the storage layout for history](./010-storage-and-schema-version.md): the absent marker's form, and whether per-era text is deduped.

### Gap list

Appended to [gaps.md](../assets/gaps.md): hatch cycle history, bag pocket per game, names as spelled in older games, and effect text splits inside a generation. These rows become obsolete and are left for [Write the final gap report](./014-final-gap-report.md) to drop: "Effect text changes after Black/White" and "Structured effect-change prose after Black/White" (now covered per generation), and the four "In-game move text", "In-game ability text", "In-game item text" and "Item, move and ability text" rows (game text never ships as a pkdex field).

### Excluded

Making every field a history field. Marking only fields with an observed difference. Changing `abilities.H` into an object. Dropping item price. Shipping snapshot text only. Shipping or merging PokeAPI effect-change prose. A version group in the redaction key. Patch-state mods as conflict evidence or cited evidence. A separate history-field table file.

Timing: wall 9m, active 9m, user 0s, wait 0s, blocked 0s | grill 4m, implement 41s, audit 3m (4 rounds) | tools 56 (16 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 147k | cost $2.87 opus-5-5 + $0.03 haiku-5-5 + $0.14 sonnet-5-5
