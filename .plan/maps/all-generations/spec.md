# pkdex all generations spec

This spec states how pkdex ships the data as it stood in every version group. It is assembled from the resolved tickets of [the map](./map.md), and each section cites them. It amends the [rebuild spec](../pkdex-rebuild/spec.md). Everything that spec says still holds unless a section here changes it. Where this spec and a cited ticket differ, the ticket wins. Where two tickets differ, the later answer that names what it supersedes wins.

Five contradictions between earlier answers were decided in an interview on 2026-12-02, in tickets 019, 020, 021, 036 and 037. This spec includes those decisions, and [section 15](#15-open-questions) lists them.

## 1. Scope and ground rules

The scope was set when the [map](./map.md) was charted, in its Destination, Notes and Out of scope. Cites [Represent mechanics that did not exist yet](./tickets/006-missing-mechanics.md), [Decide source authority for historical values](./tickets/004-source-authority-and-conflicts.md) and [Decide validation and release checks for history](./tickets/012-validation-and-release-checks.md).

- pkdex ships history for the 32 version groups it lists, side games included: everything the allowed sources can supply ([map](./map.md)). Every one of the 32 has its own mechanics row ([006](./tickets/006-missing-mechanics.md)).
- **Gap rule.** Data no source supplies gets a row in [gaps.md](./assets/gaps.md), and a missing value holds a marker ([section 3.1](#31-missing-values)). The map fills nothing by hand. It builds an empty manual fill file that the user may fill ([section 3.2](#32-manual-fill-file); [map](./map.md); [020](./tickets/020-view-missing-fields.md)). A value known to differ from the base is never filled from it ([004](./tickets/004-source-authority-and-conflicts.md)).
- **Release is on hold.** No merge to `main`, no `release.yml` run, no publish. The work builds on `wayfinder/all-generations-master`. With no users, the schema may change freely ([map](./map.md); [012](./tickets/012-validation-and-release-checks.md) keeps the release on hold).
- Out of scope: new sources beyond [section 2](#2-sources-and-dependencies), earlier patch states, games outside pkdex's list, Smogon tiers, format legality, damage calculation, Pokédex entry text, languages other than English and filling values in the manual fill file ([map](./map.md); [004](./tickets/004-source-authority-and-conflicts.md) adds the one upstream Showdown exception; [020](./tickets/020-view-missing-fields.md)).

## 2. Sources and dependencies

Cites [Find sources for side game values](./tickets/001-side-game-sources.md), [Find what can be split by version group](./tickets/002-version-group-history-sources.md), [Decide source authority for historical values](./tickets/004-source-authority-and-conflicts.md), [Choose which fields carry history](./tickets/007-history-fields.md), [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md) and [Settle where Z-A learnsets come from](./tickets/036-za-learnset-source.md).

- Every `@pkmn` package is pinned to exactly 0.10.15. `@pkmn/mods` and `@pkmn/sim` are devDependencies. pkdex keeps zero runtime dependencies. The upgrade lands before any history work, with a reviewed diff and a recorded reason for every changed value. `@pkmn/types` moves from 4 to 5.
- Upstream Showdown is allowed only for mods no `@pkmn` package ships, today `gen9legends` (Z-A and Mega Dimension presence and three mega stat overrides). Its data files are fetched at a pinned commit into the source cache, recorded in the source manifest and parsed as data, never executed. A package that ships the same mod wins. The npm `pokemon-showdown` package is not used. The mod's learnsets are read only for presence ([section 6](#6-presence)). PokeAPI's learnsets ship ([036](./tickets/036-za-learnset-source.md)).
- Champions values come from the pinned `champions` mod. The source manifest dates it and says Champions is a live game.
- `gen1jpn` applies to `red-green-japan` only. `blue-japan` takes the Gen 1 base value, and its Blizzard and Swift values are gaps.
- `gen9predlc`, `gen9dlc1` and `gen8dlc1` are never value sources, conflict inputs or cited evidence.
- pret and PKHeX are cited in reasons and research only. Nothing from them is copied into the repo. Superseded in part by [ADR 0005](../../../docs/adr/0005-raw-game-data-sources.md): raw game data (PKHeX personal and wild, Pokemon-XD-Code, pret) may be a value source as numbers and ids only, and citing them in reasons stays valid.

### 2.1 Who decides each value

1. **Presence and missing mechanics come first** ([sections 5](#5-mechanics) and [6](#6-presence)). Source authority applies only to values that exist in a group.
2. **Battle values** (species types, base stats, abilities, type chart, move power, PP, accuracy, type, priority, target, category): the `@pkmn` value from `Dex.forGen(n)` for the group's generation, then a PokeAPI version-group row applied as a difference from the generation's reference group, then `@pkmn` or Showdown mods. A mod beats a PokeAPI difference, and the disagreement is a history conflict.
3. **Game data** (in-game text, prices, learnsets, evolutions, encounters, dexes): PokeAPI only. The `gen9legends` learnsets never ship and fill no gap. Effect-change prose does not ship ([section 4.3](#43-effect-text-and-price)). Per-generation `@pkmn` effect text is in a history field and is never merged with PokeAPI prose.
4. **Ability numbers** come from PokeAPI. `@pkmn` decides only presence and slot.
5. **Side games with no override** take the generation's base value unless research shows the game differs. A value known to differ that no source supplies holds a `no-source` marker in that group ([section 3.1](#31-missing-values)), never the base value:
   - Legends: Arceus and Z-A move `power`, `accuracy`, `pp` and effects. Effects are `effect`, `shortEffect`, `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit` and `ohko`.
   - Meditite and Medicham Attack in Z-A, marked at `baseStats.atk` while the other five stats stay. Whether Mega Medicham is affected follows the sources.
   - Growth's `type` in Z-A.
   - Abilities in Legends: Arceus and Z-A. Let's Go has no abilities ([section 5](#5-mechanics)).

   Mega Dimension resolves like Legends: Z-A, so it takes the same markers. The docs carry a table, per side game, of the fields taken from the base.
6. **Unreleased hidden abilities** ship in their slot, marked `hiddenAbilityUnreleased: true`, exactly where the group's resolved `@pkmn` species entry (the generation's value, then the group's mod) has `unreleasedHidden: true`. The flag is the only source of the mark, so the mark set is the flag set and no list is curated. As of 0.10.15 the generation values flag 38 species in Gen 5, 6 in Gen 6 and 3 in Gen 7 (counting the CAP species Mumbao and Jumbao, which pkdex does not ship), and the mods `gen5bw1`, `gen6xy` and `gen7sm` add flags (164, 18 and 11 entries). These counts describe the pinned version and are not a rule. Every flagged species has an H ability. A flag value other than `true`, `false` or absent, such as `'Past'`, fails the build. Cites [Mark the unreleased hidden abilities @pkmn leaves out](./tickets/044-unreleased-hidden-abilities.md). Amended 2026-12-10 by [ticket 102](./tickets/102-leftovers-tapu-version-shadow-chart.md): `exceptions/unreleased-hidden.json` may list one forme in one group where a cited allowed source says no game of the group handed out the slot, and the mark set is then the flag set plus the listed keys. It lists the four Tapus in `sun-moon` and `ultra-sun-ultra-moon` (PKHeX encounter and gift data). [Ticket 103](./tickets/103-pumpkaboo-gourgeist-vivillon-hidden-slots.md) adds the small and large Pumpkaboo and Gourgeist sizes and Vivillon Fancy in `x-y`, `omega-ruby-alpha-sapphire`, `sun-moon` and `ultra-sun-ultra-moon` (PKHeX wild, gift and egg data). Nothing else is listed.
   - Where PokeAPI lists a hidden ability and `@pkmn` lists none, rule 4 gives the slot to `@pkmn`. Koffing and Weezing in Gens 5 to 7 ship no H ability and no mark, and their conflicts are excused at the reference groups. The four Tapus in Gen 7 are the exception since ADR 0005: the PKHeX table gives them the slot and `exceptions/unreleased-hidden.json` marks it ([ticket 102](./tickets/102-leftovers-tapu-version-shadow-chart.md)). This is a settled conflict, not a gap. Milotic's Gen 5 Cute Charm ships with no mark, because no source flags it.

### 2.2 Conflicts and simulator devices

- At every reference group the build compares PokeAPI with `@pkmn`, and each mod with the PokeAPI difference. Any disagreement is an error unless `exceptions/history-conflicts.json` excuses it. Keys read `<kind>:<id>:<fieldPath>:<vg>` ([section 12.2](#122-rulings-on-conflicting-checks)). Each reason names the winning source and the evidence. The data ships one value and no per-value source.
- An entry may carry `winner: "pokeapi"`, its one allowed value. Without it `@pkmn` wins. The entry is allowed only when a cited pret or PKHeX check shows `@pkmn`'s value is not the game's value for the key, and PokeAPI's value is the one the check shows. The reason opens `PokeAPI wins with <value>; @pkmn gives <value>.`, cites `pret/<repo> <sha>` or `PKHeX <sha>` with the file, and says the override covers the whole generation. The build checks the field, the prefix and that a citation is present, and never fetches the check. The override swaps the generation base for that one entity and field: every group of the generation starts from PokeAPI's reference-group value, then applies its own PokeAPI difference, then its mod, so mods still go last. The comparison at the reference group still runs on `@pkmn`'s value, so an override goes stale and fails the build once PokeAPI and `@pkmn` agree. An entry keyed to a non-reference group gets no comparison and fails the same way. Cites [Settle the history conflicts where a check contradicts the winner](./tickets/045-conflicts-against-checks.md) and [Let a conflict entry name PokeAPI as the winner](./tickets/047-conflict-winner-field.md).
- Known entries, all won by `@pkmn` except three won by PokeAPI (Nature Power accuracy `always` in every Gen 3 group, Toedscool and Toedscruel Grass in every Gen 9 group): PP of Recover, Soft-Boiled, Rest, Milk Drink, Slack Off, Roost and Shore Up; Mind Reader PP 5; Struggle Gen 1 PP 10; Take Heart SV PP 15; Cryogonal Gen 5 and 6 Attack and Defense; the Gen 8 power of Luster Purge, Grassy Glide, Wicked Blow and Glacial Lance. Entries that rested on a dropped patch-state mod are rechecked against `@pkmn` Gen 8 base data.
- A closed simulator-devices table lists each value `@pkmn` holds only for the simulator, what ships instead and a cited source. Examples: Bide's Gen 1 `???` type ships as Normal, `accuracy: true`, `null` and `100` follow one transform rule, and `???`'s empty chart is normalised ([section 9](#9-types-shadow-moves-and-the-type-chart)). Any device-shaped value missing from the table fails the build. Nothing is detected by heuristic.

## 3. History model

Cites [Define the history key and vocabulary](./tickets/003-history-key-and-vocabulary.md), [Choose the storage layout for history](./tickets/010-storage-and-schema-version.md) and [ADR 0002](../../../docs/adr/0002-history-keyed-by-version-group.md), which replaces generation overlays (rebuild spec line 12). `CONTEXT.md` carries the terms.

- **Unit.** One value per (entity, version group). A value a source gives only per generation applies to every group of that generation, side games and DLC groups included. A group's generation is PokeAPI's.
- **Resolution.** Each group resolves on its own: the `@pkmn` generation value, then the group's source differences, then its mods. PokeAPI rows are read against the generation's reference group. An entity absent from the reference group still takes the generation's `@pkmn` value.
- **No order.** Groups have no value order and never inherit from each other. PokeAPI's `versiongroup.order` is used only inside the PokeAPI difference step and for display.
- **DLC groups** are groups of their own and get an overlay only where a source gives them a value of their own. Patched games carry their final patch. Mega Dimension resolves like Legends: Z-A.
- **Snapshot.** Top-level values are scarlet-violet's, final patch. An entity absent from scarlet-violet keeps its last `@pkmn` Gen 9 values. Shadow records take PokeAPI values, and the `???` type has a record of its own ([section 9](#9-types-shadow-moves-and-the-type-chart)). A missing top-level value holds a marker ([section 3.1](#31-missing-values)).
- **Granularity.** Each (field, group) is `version-group` when a source specific to the group has at least one row or override for the field there, else `generation`. It records how a value was sourced, never that it was checked.
- `introducedIn`, `availability` and the event distribution `generation` keep their meaning.

### 3.1 Missing values

Cites [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md) and [Reconcile the null rule with governor scopes](./tickets/019-null-rule-and-governor-scopes.md). It replaces the `null`, `unsourced` and `unset` forms of tickets [006](./tickets/006-missing-mechanics.md), [010](./tickets/010-storage-and-schema-version.md) and [012](./tickets/012-validation-and-release-checks.md).

A missing value is a static object in the raw JSON, where the value belongs: `{ "missing": "<code>", "note": "<plain sentence>" }`. It reads without the pkdex library.

| Code | Meaning | Replaces |
|---|---|---|
| `no-source` | No source supplies the value | the `unsourced` list |
| `did-not-exist` | The mechanic or thing did not exist in that game | history `null`s |
| `none-in-this-game` | An optional field the snapshot has that has no value in that game | the `unset` list |

- There are no `unsourced` or `unset` overlay keys. Every history entry is a value or a marker, and no history value is `null`.
- **Top level.** Known holes in today's data hold a `no-source` marker: every field an `exceptions/absent-fields.json` entry names (forme `baseExperience`, `evYield`, `height` and `weight`, item `name` and `introducedIn`, a Pokédex `introducedIn`), and the fields of the Shadow records that no source supplies ([section 9.2](#92-shadow-records)). Index rows copy the marker. A field that does not apply to an entity stays left out, such as Gigantamax weight or a Shadow move's gimmick fields. Text redactions, sprite gaps and the rebuild spec's own `null`s, such as a location's `region`, are unchanged.
- **Places.** A marker takes a whole field, or one of three nested places: `abilities.H`, a `damageTaken` key and `baseStats.atk`. The types list exactly where one can sit (`T | Missing`), and the build fails on a marker anywhere else. Record types list the top-level places, and view types add those only an overlay fills.
- **A marker is a value.** Deep equality covers the note. A note gives the cause and never names the game, so equal causes give equal markers. The build task that lands the marker writes the sentences.
- **Client.** The library gives back the marker and offers `isMissing()`, because plain JavaScript treats the object as truthy. Build and client both read an `introducedIn` marker as never `future`.

### 3.2 Manual fill file

Cites [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md).

- The build ships an empty manual fill file, `tables/manual-fill.json`. Each entry holds the key of a missing value, the value, where it came from and the date: `{ key, value, source, added }`.
- `key` is `<kind>:<id>:<fieldPath>` for a top-level value, with `:<vg>` added for an overlay value.
- A filled value replaces the marker. It must match the field's type. A fill changes only the value its key names, and canonical form is computed after fills. An entry whose key holds no marker fails the build.
- Filling values is up to the user and is not part of this map. [Build the manual fill file](./tickets/038-manual-fill-file.md) builds the file.

## 4. History fields

Cites [Choose which fields carry history](./tickets/007-history-fields.md) and [Map history fields to the mechanics that govern them](./tickets/017-field-mechanic-mapping.md).

### 4.1 The rule and the inventory

A field carries history when at least one allowed source can give it a different value in some group. Each history field has an `@history` and an `@mechanic` TSDoc tag beside `@source`. The build reads the closed list from the record types.

| Record | History fields |
|---|---|
| Forme | `types`, `baseStats`, `abilities`, `evYield`, `hiddenAbilityUnreleased` (new) |
| Species | `eggGroups` |
| Move | `type`, `category`, `power`, `accuracy`, `pp`, `priority`, `target`, `critRatio`, `flags`, `effect`, `shortEffect`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko` |
| Ability | `effect`, `shortEffect`, `flags` |
| Type | `damageTaken` |
| Item | `effect`, `shortEffect`, `fling`, `naturalGift`, `price` (new) |

Every other field is current-only. The [ticket's inventory](./tickets/007-history-fields.md) says which of them also get a gap row. Nested records take the class of the field that holds them. Learnsets, encounters, Pokédexes, locations, sprites, forme `events`, forme `heldItems` and evolutions are keyed elsewhere and are not history fields. `eggGroups` keeps PokeAPI as the snapshot source and takes history from `@pkmn` per generation, compared at reference groups.

### 4.2 Governors

A governor is a mechanics key or the presence of one named entity. The table comes from [Map history fields to the mechanics that govern them](./tickets/017-field-mechanic-mapping.md). [Reconcile the null rule with governor scopes](./tickets/019-null-rule-and-governor-scopes.md) and [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md) set how each scope reads.

| Record | Field | Governor | Scope |
|---|---|---|---|
| Forme | `abilities` | `abilities` / `hiddenAbilities` | field / the H key |
| Forme | `hiddenAbilityUnreleased` | `hiddenAbilities` | field |
| Forme | `baseStats` | `specialStat` | shape |
| Forme | `evYield` | `effortYield` | field |
| Forme | `types` | presence of each named type | values |
| Species | `eggGroups` | `breeding` | field |
| Move | `category` | `moveCategory` | shape |
| Move | `type` | presence of the named type | values |
| Type | `damageTaken` | presence of each attacking type | keys |
| Item | `fling` | presence of the move Fling | field |
| Item | `naturalGift` | presence of the move Natural Gift; its `type` by type presence | field |

Every other history field has the governor `none`.

- **Whole field.** With the governor `absent`, or a presence governor reading `absent` or `future`, the field holds a `did-not-exist` marker. With `not-in-sources` it holds a `no-source` marker for every present entity of that kind.
- **Part.** Where `hiddenAbilities` is absent, `abilities.H` holds a `did-not-exist` marker and the normal abilities stay. Only formes with a hidden ability in the snapshot get it, and a forme with none leaves `H` out. Gyarados in ruby-sapphire reads `{"0":"intimidate","H":{"missing":"did-not-exist","note":"..."}}`.
- **Shape.** `specialStat: combined` and `moveCategory: by-type` change how the value reads and never make it missing.
- **Values and keys.** These scopes never turn the whole value into a missing one. Shadow moves keep `type: "shadow"` at the top level, and older type charts simply lack entries such as Fairy.
- **Unknown presence.** A presence governor that reads `unknown` fails the build, and a human decides. No case exists today: Fling and Natural Gift have `introducedIn` 4, so in Colosseum and XD they read `future`, which wins over unknown coverage.

### 4.3 Effect text and price

- `effect` and `shortEffect` on moves, abilities and items come from `@pkmn` per-generation `desc` and `shortDesc`, at `generation` granularity, and the schema reference says the text repeats across a generation. About 1,003 older texts, 317k characters, 1.6 MB raw when written into every group. It is upstream MIT prose under the rebuild copyright rules. A text redaction removes the field from the snapshot and every overlay of the entity, leaves no marker, and the validator accepts the absence. NOTICE needs no new wording.
- PokeAPI effect-change prose does not ship. The Emerald and Platinum splits inside a generation are a gap.
- `price?: { buy?: number; sell: number }` comes from PokeAPI `itemprice`, in Pokédollars. `buy` is absent where the item is not sold, and a `sell` of 0 stays. The snapshot takes the scarlet-violet row. A group with no row never takes the snapshot's price ([section 12.2](#122-rulings-on-conflicting-checks), ruling 3).
- `hiddenAbilityUnreleased` is `true` or left out in the snapshot, never `false`.
- Move `flags` stay the raw `@pkmn` flags of each generation.
- `gimmick`, `zMove`, `maxMove`, `zCrystal` and `gmaxForme` are current-only and never hold a marker. They apply only where the gimmick's moves are present. There are no gimmick mechanics.

## 5. Mechanics

Cites [Represent mechanics that did not exist yet](./tickets/006-missing-mechanics.md), [Decide how evolutions work per game](./tickets/008-evolution-history.md), [Map history fields to the mechanics that govern them](./tickets/017-field-mechanic-mapping.md) and [Decide validation and release checks for history](./tickets/012-validation-and-release-checks.md).

`tables/mechanics.json` has one explicit row per version group with every key. No row inherits. Each cited row has `source`, `check`, `reason` and `added`. A row the build cannot cite is `not-in-sources`. A side game takes its generation's state and check unless it is known to differ, and a difference no source shows is `not-in-sources`. Each version group record gains `mechanics` with the states only.

| Key | States | Non-default rows |
|---|---|---|
| `abilities` | present, absent, not-in-sources | absent: Gen 1 groups (japan included), gold-silver, crystal, Let's Go. not-in-sources: legends-arceus, legends-za, mega-dimension |
| `hiddenAbilities` | present, absent, not-in-sources | absent: wherever `abilities` is, plus Gens 3 and 4, Colosseum and XD. not-in-sources where `abilities` is |
| `natures` | present, absent, not-in-sources | absent: the six Gen 1 and 2 groups |
| `heldItems` | present, absent, not-in-sources | absent: the four Gen 1 groups. not-in-sources: Let's Go, legends-arceus, legends-za, mega-dimension |
| `specialStat` | split, combined, not-in-sources | combined: the four Gen 1 groups |
| `moveCategory` | per-move, by-type, not-in-sources | by-type: Gens 1 to 3, Colosseum and XD |
| `evolution` | present, absent, not-in-sources | not-in-sources: champions |
| `breeding` | present, absent, not-in-sources | absent: the four Gen 1 groups. not-in-sources: Colosseum, XD, Let's Go, legends-arceus, legends-za, mega-dimension |
| `effortYield` | present, not-in-sources | not-in-sources: the six Gen 1 and 2 groups, Let's Go, legends-arceus, legends-za, mega-dimension |

- The key set is closed at nine. Adding a key is a schema change.
- Gen 1 keeps six stats with `spa` equal to `spd`. Category before Gen 4 is `@pkmn`'s type-derived value, with status moves still `status`.
- `effortYield` resolution: a `pokemonstatpast` row holds up to and including its `generation_id`, and forms without a row take the current yield. The 151 Gen 1 `special` rows with effort 0 are not read.
- The mechanics table drives the stripping of leaked `@pkmn` values. A stripped value must be explained by a mechanics row, a simulator-devices row or the absence of a governing entity.
- A whole-field governor that is `absent` or `not-in-sources` leaves a marker in the field ([section 4.2](#42-governors)).
- Legends: Arceus styles, effort levels, frostbite and drowsy, Z-A cooldowns and Let's Go awakening values get no field and go on the gap list and `docs/limitations.md`. Champions' stat formula goes only into the limitations page. Champions' PP cap ships as the PP.

## 6. Presence

Cites [Model what exists in each game](./tickets/005-presence-per-game.md), [Choose the storage layout for history](./tickets/010-storage-and-schema-version.md), [Settle presence of the ??? type](./tickets/021-unknown-type-presence.md), [Settle where Z-A learnsets come from](./tickets/036-za-learnset-source.md) and [Settle the gap row check](./tickets/037-gap-row-check.md) and [Let a presence exception say absent](./tickets/068-presence-exception-absent.md) and [Derive forme absence from PokeAPI's form introduction group](./tickets/074-forme-introduction-group-absence.md).

- Formes, moves, abilities and items are present or absent per group. A present entity may be `unobtainable`, from `@pkmn`. A species is present when any forme is. Presence does not depend on learnsets or Pokédex entries. Appearances carry none, which is a gap.
- An absent entity reads `future` when its own `introducedIn` is later than the group's generation, else `absent`. Neither is stored. Presence before `introducedIn` fails. An entity whose `introducedIn` is a marker is never `future`.
- Coverage per (kind, group) is `sourced`, `partial` or `not-in-sources`, from a cited table. A `partial` kind carries a cited scope note. Entities of a `not-in-sources` kind, or outside a partial scope, read `unknown`. `exceptions/presence-unknown.json` can make one pair `unknown`, or `present` or `absent` with a citation.
- **Presence overrides.** A `present` or `absent` entry cites a positive statement about its cell, from PokeAPI or `@pkmn` (a column or file the build does not read counts), or from a pinned `pret/<repo> <sha>` or `PKHeX <sha>` check with the file and lines. A missing row in a partial table (learnsets, encounters, rosters, a TM list) never counts, and neither does a wiki. A pinned decompilation's complete whole-game table for the kind (species constants, base stats, graphics) that lacks the entity does count as absence. A debut in a later group counts as absence only when that group follows the cell's group in release order, which PokeAPI's group ids do not follow. The build requires a citation token (`PokeAPI <file or endpoint>`, `@pkmn <path>`, `pret/<repo> <sha>` or `PKHeX <sha>`) in the reason of every `present` and `absent` entry, and review checks the rest. The build fails an `absent` forme or move entry when a PokeAPI learnset row in that group names the forme directly or names the move. An `absent` entry is stale when the cell reads absent without it. A `present` entry is stale when the cell reads present without it, unless it excuses check 22.
- Without a source today: species and formes in Colosseum and XD; every move other than the Shadow moves there, so `moves` is `partial` with the Shadow moves as its scope (the game's move list only removes one, and a row proves nothing); items in Colosseum, XD, Mega Dimension, Let's Go, Legends: Arceus and Z-A; non-battle items in BDSP. Build tickets add a gap row for each such cell or entry, and no build check matches them ([section 13](#13-gaps)).
- Sources: mainline groups use that generation's `@pkmn/data` filter; Let's Go and Champions their `@pkmn/mods` mod; BDSP and Legends: Arceus their `@pkmn/sim` mod, through `FormatsData` and learnsets; Z-A and Mega Dimension upstream `gen9legends` for formes and moves. PokeAPI `itemgameindex` decides PokeAPI-only items, per generation. Where both have an item and disagree it is a conflict with field `presence`.
- **Z-A learnsets.** `gen9legends` is read only for presence, and PokeAPI's learnsets ship. The build fails if PokeAPI `legends-za` lists a forme or move that the mod marks absent, unless an exception excuses it. Nihil Light is in PokeAPI `legends-za` but in no mod learnset, so it gets a cited `present` entry in `presence-unknown.json`. An excuse that keeps the mod's absence is a `history-conflicts.json` entry with field `presence`.
- **DLC learnsets.** A DLC group has no learnsets of its own, because its games hold one learnset table for the base games and the DLC. `version-groups.json` names the expanded group in `expansionOf`, written from the same list that copies the presence roster. `learnsets.get` and `moves.learners` with a DLC group read that group's rows and report it in `versionGroup`. Nothing is copied. `machines.get` keeps the DLC group's own table. The build fails if PokeAPI holds learnset rows for a DLC group, or if a DLC machine (number, item, move) is not in the expanded group's table. Cites [Decide whether Mega Dimension serves the Z-A learnsets](./tickets/061-mega-dimension-za-learnsets.md).
- Measured: PokeAPI `legends-za` has 23,776 raw learnset rows, `mega-dimension` has 0, and all 132 Hyperspace species have `legends-za` learnsets. `gen9legends` at Showdown commit `3d2b7c4d040a68d4c7790ba594699fa02ccbf070` (MIT) shares 390 formes and 15,139 forme-move pairs with PokeAPI, with 208 pairs only in PokeAPI, 1 only in the mod and all 5,120 shared level-up levels equal. `@pkmn/mods` 0.11.0 has no `gen9legends`.
- Sub-mods `gen3rs`, `gen3frlg`, `gen4pt`, `gen5bw1`, `gen6xy`, `gen7sm` give their groups their own presence. Other groups take the generation's, less the formes the debut-group rule removes. DLC groups take the base game's final-patch presence.
- **Debut-group absence.** PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id` (GraphQL `pokemonform.versiongroup`, the relation on `version_group_id`) is each form's debut group. A forme reads `absent` in a group when the group takes generation presence for formes (no forme source of its own, and not a DLC group), the source verdict is present or unobtainable, and the debut group is in the same generation and follows the group in release order. A debut in a DLC group counts as its base game's group, so the base game keeps the forme. A forme's debut group is the earliest, in release order, of the debut groups of the `pokemon-form` rows that the build's form resolution (`resolveFormRow` in `scripts/ids/crosswalk.ts`, rebuild spec section 5.5: exact name, crosswalk entry, then a default row follows its `pokemon` row) resolves to the forme, to one of its appearances, or to a split that names it. A forme no row resolves to, a row with no debut value, or a debut in another generation derives nothing, and `introducedIn` already covers a later generation. Release order is a constant beside `REFERENCE_GROUPS` in `scripts/history/groups.ts`, one entry per version group by first release in any region, with the month in a comment. The build fails when it does not name every version group exactly once. PokeAPI's group ids and `order` column both put Emerald before FireRed-LeafGreen, so neither stands in for it. A presence exception outranks the rule, and an `absent` entry is stale when the rule already makes its cell absent. The rule runs before check 22 and the other presence checks, so a forme it makes absent is not present to them. A cell the rule makes absent counts as a group-specific override for check 10, so a group with one has `presence.formes` at `version-group` granularity. A derived-absent forme that a PokeAPI learnset row in that group names directly fails the build unless a cited `present` entry covers the cell. The build report gives one `presence:debut-group-absent` line per group with the count and the forme ids, and nothing ships on the record. Sub-mod groups keep their own verdict where PokeAPI gives a later debut group, and [Check the sub-mod formes PokeAPI says debut later](./tickets/078-submod-later-debut-formes.md) covers those six cells. Cites [Derive forme absence from PokeAPI's form introduction group](./tickets/074-forme-introduction-group-absence.md).
- **Champions battle formes.** The Champions mod has `FormatsData` rows for the base formes and none for some battle formes, which then inherit Generation 9. A forme with no row of its own, which would read `present` or `unobtainable`, reads `absent` when every forme its `battleOnly` names reads `absent` there. The rule only demotes, follows `battleOnly` (a name or a list) and not the species' base forme, and reads source verdicts, so a presence entry for a parent does not move its battle formes. Cites [Make a Champions battle forme read absent when the formes it battles from are absent](./tickets/087-champions-battle-forme-absence.md).
- In a non-reference group that takes generation presence and has PokeAPI learnset rows, a present forme with no learnset row fails the build until `presence-unknown.json` lists it as `unknown`, `present` or `absent`.
- `availability` stays. It is `standard` or `unobtainable` exactly when the entity is present in scarlet-violet, and the unobtainable mark matches. `Gigantamax` maps to `past`.
- Old-only entities follow the rebuild ID rule. IDs never carry a generation or game. Two entities taking one ID fail the build.
- Types and natures are present from their `introducedIn` generation on. A type with `lastGeneration` is present only through that generation, and reads `absent` after it. Only `???` has one today (4), so it is present in Gens 2 to 4. The build and the client use this one rule. The Shadow type follows Shadow move presence.

## 7. Evolutions

Amends rebuild spec section 8. Cites [Decide how evolutions work per game](./tickets/008-evolution-history.md).

- `versionGroups` is renamed `recordedIn`, meaning unchanged. It names where PokeAPI recorded a method, not every group where it works. `current` is renamed `isDefault`, PokeAPI's `is_default`, and names no game.
- A per-group view is derived from the chain file. Edge status is decided in order: (1) the group's `evolution` mechanic, where `not-in-sources` makes every edge `unknown` and `absent` makes it `absent`; (2) forme presence, where an absent end makes the edge `absent`, else an unknown end makes it `unknown`; (3) mod pruning through `evos` or `prevo` in the Let's Go, BDSP and Legends: Arceus mods.
- The one stored field is `absentIn: [vg]` on a chain edge.
- Each method in a group carries `recorded`, true when `recordedIn` includes it. False means no source speaks, never that the method fails.
- A mod that drops an edge with a method recorded in that group, and a recorded method naming an item, move or ability absent there, fail until excused.
- `exceptions/evolution-source-errors.json` lists wrong PokeAPI rows by exact row, with reason and upstream issue. A listed row is removed, never replaced, and a listed row that vanishes upstream fails. First entry: the Feebas trade with Meteorite tagged BDSP. This narrows the rebuild rule that every PokeAPI row ships.
- Every evolution keeps a default method, and default edges are still checked against `@pkmn` `prevo`.
- The gap row for the full per-game method list covers every group.

## 8. Wild held items

Cites [Decide how wild held items ship](./tickets/009-wild-held-items.md).

- `Forme.heldItems` stays a flat `{ item, game, rarity }[]`, one entry per item per game, sorted by game order then item ID. It is per game because Diamond and Pearl differ. Its doc reads "Items Pokémon of the forme hold when the player gets them in a game, as PokeAPI lists them, one entry per item per game. In most games these are wild Pokémon. In Colosseum and XD see the game's held item coverage notes."
- Each game gets `heldItemCoverage: { status, notes? }` in `games.json`, status `present`, `absent` or `not-in-sources`, from `tables/held-item-coverage.json` (`game`, `status`, `source`, `reason` unless present, `notes: { note, cite }[]`, `added`).
- Expected: 24 present, 6 absent (red, blue, yellow, red-japan, green-japan, blue-japan), 23 not-in-sources.
- Colosseum and XD rows ship, with notes citing only PokeAPI: every row has rarity 100 and the source does not say whether the Pokémon are wild or snagged.
- The six dropped Minior colour rows pass because the kept forme carries the same rows.

## 9. Types, Shadow moves and the type chart

Cites [Map history fields to the mechanics that govern them](./tickets/017-field-mechanic-mapping.md), [Decide the shape of Shadow moves and the Shadow type](./tickets/016-shadow-moves-and-type.md), [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md) and [Settle presence of the ??? type](./tickets/021-unknown-type-presence.md).

### 9.1 The chart and `???`

- Every type a history value names and every `damageTaken` key must be present in the group. Keys are exactly the attacking types present. A key whose multiplier no source supplies holds a marker, and an absent attacking type simply has no key. This strips `@pkmn`'s leaked Fairy key.
- Not shipped, on purpose: `@pkmn`'s weather and status keys in `damageTaken` (`par`, `brn`, `powder`, `prankster` and the like). The Shadow type is outside this chart ([section 9.2](#92-shadow-records)). Tera, Stellar as an attacker, inverse battles and ability effects are not chart data.
- `fling` and `naturalGift` hold a `did-not-exist` marker where Fling or Natural Gift is absent. The snapshot `naturalGift` holds that marker, and its values sit in the Gen 4 to 7 overlays. In those groups an item with no Natural Gift data holds `none-in-this-game`.
- A new type record, name `???`, ID `unknown`, holds Curse in Gens 2 to 4. It has `introducedIn` 2, `lastGeneration` 4 and `sourceIds.pokeapi` `"unknown"`. It is never an attacking key. Its top-level `damageTaken` is neutral to all 18 `@pkmn` attacking types, and the Gen 2 to 4 overlays rewrite the smaller chart. The schema reference says the ID is unrelated to the presence state `unknown`.
- `lastGeneration` is a new optional, current-only field on type records, set only on `???`. The build checks it against `@pkmn/data`.
- PokeAPI's six `typeefficacypast` rows are compared with `@pkmn` at reference groups.

### 9.2 Shadow records

- 18 Shadow moves and the Shadow type ship, present only in Colosseum and XD. XD has all 18 and Colosseum has Shadow Rush alone: a move with no row in a game's own Pokemon-XD-Code move list is absent there, and Bulbapedia's Shadow move page must agree ([ticket 167](./tickets/167-shadow-moves-colosseum-roster.md)). Their top-level values are PokeAPI's, at `generation` granularity, with XD's table values over them. Shadow Rush alone has `history`, under `colosseum` alone, holding only `power`, `effect`, `shortEffect` and `hpCut` ([Decide whether Shadow moves carry a Colosseum history](./tickets/153-shadow-move-colosseum-history.md)). The "move id > 10000" drop and the `shadow` type drop are removed. Any other PokeAPI move id over 10000 fails.
- `Move` is `StandardMove | ShadowMove`, narrowed on `type === 'shadow'`. `PokemonType` is `StandardType | ShadowType`, narrowed on `id === 'shadow'`. `ShadowMove` types `num` and the other fields no source supplies as `Missing`, and declares the gimmick fields `?: never`. `ShadowType` types `damageTaken` as `Missing`. Standard records keep `num`, `pp`, `flags` and `damageTaken` as values at the top level.
- Shadow moves: `introducedIn` 3, `availability: past`, `category` from PokeAPI damage class, `power` left out where PokeAPI has none (it does not apply), `accuracy` null read as `always` (checked against shared moves), `priority` 0, `effect` and `shortEffect` verbatim PokeAPI prose under redaction rules, no learnset rows.
- No source supplies `num`, `pp`, `flags`, `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit` or `ohko`, so the top-level record holds a `no-source` marker for each. The Colosseum and XD overlays write nothing for them, because the marker is the snapshot value. The effect chance does not ship.
- `tables/pokeapi-move-targets.json` maps `selected-pokemon` to `normal`, `opponents-field` to `foeSide`, `entire-field` to `all`, each cited with the Gen 3 share, which must be a strict majority.
- The Shadow type has `sourceIds.pokeapi` only. It is present exactly where a Shadow-type move is. Its top-level `damageTaken` is a `no-source` marker. In Colosseum and XD every other present type, `???` included, holds a `no-source` marker at `damageTaken.shadow`, so its overlay writes the whole chart.
- Colosseum and XD stay `by-type`. Shadow moves take PokeAPI's per-move class, both mechanics rows say so in `reason`, and the by-type check skips the Shadow type.

## 10. Storage, schema version and size

Cites [Choose the storage layout for history](./tickets/010-storage-and-schema-version.md), [Decide validation and release checks for history](./tickets/012-validation-and-release-checks.md), [Prototype asking the client about a game](./tickets/011-client-api-for-games.md) and [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md).

### 10.1 Overlays

- Each record with history fields gets `history?: { [vg]: overlay }` in its existing file. An overlay is `{ field: value or marker, ... }`, a group-major difference from the snapshot that never chains. Effect text is written into every group, with no dedupe.
- A field left out of an overlay means the snapshot applies. A marker means the value is missing there, and its code says why ([section 3.1](#31-missing-values)). An object or array value is the whole value, and an overlay may add a field the snapshot lacks.
- Mechanic markers and group-wide `no-source` markers are written out. No overlay value equals the snapshot, markers included. `none-in-this-game` sits only on an optional field the snapshot has. Empty overlays and empty `history` are omitted. There are no reserved keys.
- Present and `unknown` entities may hold overlays. An overlay for an absent entity fails.
- **Nested markers.** At `abilities.H`, a `damageTaken` key or `baseStats.atk`, the overlay writes the whole parent value with the marker inside. There are no key paths.

### 10.2 Amendments to rebuild spec 13.2, layout

- New `presence/{vg}.json`, one per group: `{ formes: { present, unobtainable?, unknown? }, moves, abilities, items }`, IDs sorted by code point. `present` includes unobtainable IDs. `unknown` lists only `presence-unknown.json` entries and entities outside a partial scope. A `not-in-sources` kind has no key. DLC rosters are byte-equal to the base game's. The build fails if a roster has a key for a `not-in-sources` kind or lacks one for a `sourced` or `partial` kind. Every other entity of a listed kind is absent. No `sameAs` links.
- Embedded `history` in `species/{id}.json`, move, ability and item files and `types.json`.
- New generated `indexes/version-groups/{vg}.json`: `{ [kind]: { [id]: partial index row } }`, only history index fields, only where they differ from the snapshot row. A field may hold a marker. Never a source of truth. 228 KB per group at most, estimated from measured history field sizes with every row differing and before markers. The build measures the real size.
- New generated `indexes/item-holders.json`, shaped `{ item: [forme, game, rarity][] }`, for `items.heldBy`, 138 KB measured. No other per-group index.
- `version-groups.json` gains `mechanics`, `presenceCoverage` (`{ formes, moves, abilities, items }`) and `granularity`, which lists only `version-group` entries keyed `kind.field` or `presence.kind`. `games.json` gains `heldItemCoverage`. Chain edges gain `absentIn`. No VersionGroup `order` field is decided.

### 10.3 Amendments to 13.5 and 13.6

- 6.1 and 13.5: a field with a known hole holds a `no-source` marker instead of being left out, and an `exceptions/absent-fields.json` entry is still needed. A history field with an absent governor holds a marker, never `null`, so history adds no exception to "never written as null". Any new `null` in a history field fails.
- `schemaVersion` moves from 1 to 2 once, in the first build task that ships history, covering every shape change of this map, markers included. The package takes the next 0.x minor, and the changelog carries "Breaking (schema)". `meta.json` gets no history flag.
- 13.6: estimate about 69 MB against today's 64.3 MB: rosters about 2.4 MB, overlays 2 to 2.5 MB. Markers add a rough, unmeasured 1 to 4 MB on top ([020](./tickets/020-view-missing-fields.md)). The 1 MB file cap and 100 MB tree cap still fail the build, with a warning at 80% of the file cap. The build measures these.

## 11. Client API

Amends rebuild spec section 14. Cites [Prototype asking the client about a game](./tickets/011-client-api-for-games.md) and its [decision report](./assets/011-client-api-for-games-report.md), [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md), [Settle how a view answers Pokédex, location and catalog calls](./tickets/071-view-uncovered-calls.md) and [Settle presence of the ??? type](./tickets/021-unknown-type-presence.md). The prototype files are throwaway.

- `await dex.at(group)` or `await dex.at({ game })` returns a view of the group, or of that one game. It answers every call as of it except the dataset-wide calls listed below. An unknown ID rejects with `bad-argument`, and a game ID passed as a string, when it is not also a group ID, gets an error that names both forms. The view carries `versionGroup` (`id`, `generation`, `games`, `mechanics`, `presenceCoverage`, `granularity`). A view rejects the `versionGroup` and `game` options too.
- The plain `dex` stays the scarlet-violet snapshot and keeps raw `history`. Every call checks option keys, and an unknown key is `bad-argument` with a hint naming `dex.at`.
- **Removed from the plain dex:** the `versionGroup` option on `learnsets.get` and `moves.learners`, the `game` option on `encounters.forForme` and `forSpecies`, and the group argument of `machines.get`, which moves to the view. Without a group, learnsets keep today's default order and encounters return every game. A group named by a view never falls back.
- `get` returns `undefined` for an unknown ID, `{ id, name, presence }` for `absent` or `future`, and for `present` or `unknown` the snapshot with the overlay applied and `history` removed, plus `presence` and `unobtainable?`. Markers stay where they are. No field is removed, and there is no `unsourced` list.
- The library gives back markers on the plain dex and on views, and exports `isMissing()`.
- Presence order: `future`, then `unknown` from coverage or roster, then present from the roster, else `absent`. Types have no roster: they follow `introducedIn` and `lastGeneration`, and the Shadow type follows Shadow moves ([section 6](#6-presence)).
- `AsOf<Rec>` distributes over `Move` and `PokemonType` so `shadow` still narrows, with one member each for the `absent` and `future` presence literals. View types mark every field that can hold a marker as `T | Missing`.
- `unknown` speaks only about presence, so an unknown entity's values resolve like any other.
- Lists hold present and unknown entities, each row with `presence` and `unobtainable`, and filter on the snapshot index row plus the sparse group row. `availability` is rejected in a view. A field holding a marker matches only `{ not }`.
- Evolution edges carry `status` and methods carry `recorded`; `absentIn` and `recordedIn` are removed. `evolvesInto` and `evolvesFrom` skip absent edges, and `chain` keeps them.
- `heldItems` keeps the view's games' rows, is a `did-not-exist` marker for coverage `absent` and a `no-source` marker for `not-in-sources`. The stored `Forme.heldItems` list does not change.
- `learnsets.get`, `moves.learners`, both encounter calls and `machines.get` pass the view's group or games to today's code. The type chart resolves from `types.json`. A DLC group's view reads the learnsets of the group it expands ([section 6](#6-presence)).
- `items.heldBy(itemId)`, on the plain dex (every game) and on a view (its games), returns `{ forme, game, rarity }[]` from `indexes/item-holders.json`, and `undefined` for an unknown item.
- **Pokédexes on a view.** A dex is `present` when the group's `pokedexes` lists it, so a DLC group has its own dexes and not its base group's. `get`, `list` and `bySource` otherwise follow the entity rules above: an unlisted dex is `future` when its `introducedIn` is a number above the group's generation, else `absent`, or `unknown` under `pokedexCoverage` `not-in-sources`. No group lists `national`: it is `unknown`, and `absent` under `no-dex`. Its entries on a view drop `future` species and keep `absent` ones. A regional dex keeps its entries and `versionGroups` as the dataset states them.
- `pokedexes.forSpecies` returns `{ pokedex, number }` from the present and unknown dexes whose view entries name the species, `national` first, `[]` for none and for a `future` species, and `undefined` for an unknown species.
- The build fails with `pokedex:future-entry` when a group's own dex, `national` left out, lists a species from a later generation. The build report lists, as `pokedex:absent-entry`, the species such a dex lists whose formes are all `absent` in the group.
- **Dataset-wide on a view:** `locations.get`, `list` and `bySource`, `locationAreas.list` and `bySource`, and `games`, `versionGroups`, `generations`, `learnMethods`, `formes.species` and `meta`. No source says which locations or learn methods a group has. `locationAreas.get` keeps the encounters of the view's games.

## 12. Validation and release

Cites [Decide validation and release checks for history](./tickets/012-validation-and-release-checks.md). The check list is [Appendix A](#appendix-a-check-inventory).

### 12.1 Gate layout, resolver and schemas

- New modules `scripts/checks/history.ts`, `presence.ts` and `mechanics.ts`. Evolution, held item, Shadow and reference checks extend `evolutions.ts`, `core.ts` and the integrity pass. Every check has a stable id and fails the build.
- Stale entries in `history-conflicts.json`, `presence-unknown.json` and `evolution-source-errors.json` fail. Older exception files keep report-only staleness.
- The build derives each entity's strict overlay zod schema from the record schema and the tags: each history field optional, taking a value or a marker at the places the types list. `did-not-exist` needs a whole-field or part governor, and `none-in-this-game` an optional field. An `@history` tag on a missing field fails. One derived schema is snapshot-tested, and overlay schemas go through `toJsonSchemas()`. `presence` gets an `OUTPUT_SCHEMAS` entry, and an output with no schema or allowlist place fails a test.
- A marker anywhere the type does not list `Missing` fails the build, at the top level and in overlays.
- A pure `applyOverlay(record, vg)` in `src/`, with no I/O and no `scripts/` imports, is shared by the gate and the client. It lands with the first task that ships history.
- Per-field checks and findings hooks run over every resolved (record, group) view. Each hook declares `snapshot-only` or `per-view`, and a hook that declares neither fails; the availability check is `snapshot-only`. Each (record, group) is resolved once and shared across hooks.
- Every ID an overlay names must exist and be `present` or `unknown` there, excused only through `history-conflicts.json`.
- `history:canonical` fails a value or marker equal to the snapshot. `history:order` requires `history` keys in `version-groups.json` order, overlay fields in record order and roster IDs sorted by code point. A CI test builds the fixture twice and compares bytes.

### 12.2 Rulings on conflicting checks

These override any row in Appendix A that differs.

1. Nine mechanics keys, closed. `mechanics:keys` requires all nine on all 32 groups.
2. Presence coverage is `sourced`, `partial` or `not-in-sources`. A `partial` kind needs a roster key and a cited scope note in the coverage table.
3. Item `price`: where the snapshot has one and no source gives one for the group, a `no-source` marker. `none-in-this-game` only if a source says there is none. No snapshot price and no group price writes nothing.
4. `hiddenAbilityUnreleased` is never `false`, holds `did-not-exist` where `hiddenAbilities` is absent, and `none-in-this-game` where the snapshot is `true` but the group's ability is released.
5. A field holds a `did-not-exist` marker exactly when a whole-field governor is absent in the group (for the snapshot, in scarlet-violet), and `abilities.H` holds one where `abilities` is present, `hiddenAbilities` is absent and the forme has a hidden ability in the snapshot. Shape, values and keys governors never make one. An `unknown` presence governor fails the build. No history value is `null`. Tests cover both directions ([019](./tickets/019-null-rule-and-governor-scopes.md)).
6. Conflict keys read `<kind>:<id>:<fieldPath>:<vg>`, where `fieldPath` may name a nested place (`field.key`). Presence uses field `presence`. Evolution uses kind `evolution`, id `<fromForme>><toForme>`, field `absentIn` or `ref.<kind>.<id>`. A malformed key fails at load.
7. No entry cites a patch-state mod, and the build checks it.
8. Presence before `introducedIn` fails, in the presence module.
9. Difference counts are re-measured on 0.10.15 in the build report. Only shrink gates on them.
10. Held item check 3 maps each game to its group before comparing. This also covers the inventory's differing row counts between games and groups.
11. The Shadow type's whole `damageTaken` is a top-level `no-source` marker, and its overlays write nothing for it.
12. Nested markers follow [section 10.1](#101-overlays) and replace key paths.
13. No build check matches missing values or `not-in-sources` rows to `gaps.md` ([037](./tickets/037-gap-row-check.md)). This replaces the gap row requirement in Appendix A rows 24, 25, 34 and 40.

### 12.3 Three checks the client adds

1. Every game in a version group shares one held item coverage status.
2. A marker appears only where the field's type lists `T | Missing` ([section 12.1](#121-gate-layout-resolver-and-schemas)). This replaces the check on `unsourced` names.
3. The build report gives the size of each per-group index. It is a report, not a byte budget.

### 12.4 Goldens, shrink and bump detector

- Goldens gain `history`. `bun run golden --write` rewrites listed IDs only and refuses without `--write`. New goldens: one roster, a DLC roster equal to its base, and `version-groups.json` with red-blue mechanics.
- `tests/golden/history-facts.json` holds hand-written `{ kind, id, vg, path, expected, cite }` facts checked through `applyOverlay` by the gate and the client tests. No command writes it and `cite` is never empty. Seeds: Gen 1 Clefable is Normal; Gen 1 Gengar's abilities are a `did-not-exist` marker; Gen 1 `spa` equals `spd`; Curse is `unknown` in Gens 2 to 4; a Colosseum type holds a `no-source` marker at `damageTaken.shadow`; Shadow Rush's record; the Electirizer rarity differs between Diamond and Pearl; Feebas in ORAS (both methods, only beauty recorded); Feebas in BDSP (row dropped); Leafeon in Sword and Shield; Alolan Raichu (default, no Scarlet and Violet claim); Champions (every edge `unknown`).
- Shrink: `countExtras` gains `history.<kind>` (overlays) and `presence.<vg>.<kind>` (present IDs). A drop needs `shrink-acceptance.json`.
- Bump detector, fixed before the history build, each with a unit test: fingerprint every interface reachable from a docs `PAGES` root; expand aliases and literal unions one level (widening additive, narrowing breaking, and a field type that gains `Missing` is retyped and so breaking); diff the API report as a multiset of lines per file; `history:keys` requires version-group IDs; fold `presence/*.json` into one path pattern and read rosters as `presence` IDs, removal breaking unless in `renames.json`. A dropped group key is a patch. Value changes add no signal.

### 12.5 Docs, CI and build report

- Entity pages get a generated History section (fields, granularity, governors). New `presence` page and overlay reference page. The overlay page covers the marker and its codes, where it can sit, resolution and the manual fill file. `version-group` documents its new fields. `history` is `@source derived`, and `docs:check` lints interfaces reachable from `PAGES`, map value types included. `docs/limitations.md` drops "There are no per-generation values", links the gap report and carries the side-game inferred-fields table.
- The CI fixture covers red-blue, gold-silver, colosseum, xd, diamond-pearl, omega-ruby-alpha-sapphire, brilliant-diamond-shining-pearl, sword-shield, scarlet-violet and champions. Every new check and every history fact runs in CI, and each new check has a unit test with a failing input that also runs through the real gate. The docs job runs `bun run api-report` then `git diff --exit-code api/`. No live build in CI.
- The build report lists the ten largest history files, overlay, difference and presence counts, mapped held items, dropped Minior rows and a missing-values section. That section lists every missing value (kind, ID, field path, group or top level, code), counts them per `kind.field` per group, gives the bytes the markers take and lists the `not-in-sources` coverage and mechanics cells ([037](./tickets/037-gap-row-check.md)). Nothing gates on it. The build never reads `.plan/`.

### 12.6 Release checklist

The release stays on hold. [Prepare the release checklist](./tickets/035-release-checklist.md) owns the three open problems from the last map:

- The encounter coverage table omits 11 games with no data.
- The changelog says `renames.json` maps old IDs, but the file is empty.
- `release.yml` publishes with provenance from a private repo, untested and expected to fail.

## 13. Gaps

[gaps.md](./assets/gaps.md) is the list. Build tickets add rows, and no build check matches missing values to them ([037](./tickets/037-gap-row-check.md)). [Write the final gap report](./tickets/014-final-gap-report.md) turns it into a report, reconciles it by hand with the build report's list of missing values, reviews that no `absent` mechanic row has a gap row, checks rows against the final build and drops superseded rows named by tickets 007 and 009. The build adds game-only mechanics to `docs/limitations.md`. The user may later fill missing values in the manual fill file ([section 3.2](#32-manual-fill-file)).

## 14. Build order

| Task | Blocked by (besides this spec) |
|---|---|
| [Upgrade @pkmn and add the mod packages](./tickets/015-upgrade-pkmn-packages.md) | |
| [Fix the bump detector for history](./tickets/022-bump-detector-fixes.md) | |
| [Build the version group source layer](./tickets/023-version-group-sources.md) | 015 |
| [Build the mechanics table](./tickets/024-mechanics-table.md) | 023, 037 |
| [Build presence rosters](./tickets/025-presence-rosters.md) | 024, 021, 036 |
| [Build the history core and type history](./tickets/026-history-core.md) | 022, 025, 019, 020, 021 |
| [Mark the missing values in today's data](./tickets/039-mark-todays-holes.md) | 020, 026 |
| [Build the manual fill file](./tickets/038-manual-fill-file.md) | 020, 026, 039 |
| [Build move history](./tickets/027-move-history.md) | 026, 020 |
| [Build forme and species history](./tickets/028-forme-species-history.md) | 026, 020, 039 |
| [Build ability and item history](./tickets/029-ability-item-history.md) | 026 |
| [Build Shadow moves and the Shadow type](./tickets/030-shadow-records.md) | 027 |
| [Build per game evolutions](./tickets/031-per-game-evolutions.md) | 026 |
| [Build held item coverage](./tickets/032-held-item-coverage.md) | 024 |
| [Build the per group indexes](./tickets/033-view-indexes.md) | 027, 028, 029, 030, 032 |
| [Build the game view and strict options](./tickets/018-game-view-and-strict-options.md) | 020, 021, 031, 032, 033, 039 |
| [Finish history docs and the build report](./tickets/034-history-docs-and-report.md) | 018, 031, 032, 037, 038 |
| [Prepare the release checklist](./tickets/035-release-checklist.md) | |

## 15. Open questions

None is open. The five contradictions between earlier answers were decided in an interview on 2026-12-02:

1. [Reconcile the null rule with governor scopes](./tickets/019-null-rule-and-governor-scopes.md): only whole-field and part governors make a value or part missing, and an `unknown` presence governor fails the build ([section 4.2](#42-governors)).
2. [Settle which fields a view may be missing](./tickets/020-view-missing-fields.md): a missing marker replaces `null`, `unsourced` and `unset`, and a manual fill file is added ([section 3.1](#31-missing-values)). The ticket lists the choices derived from these decisions.
3. [Settle presence of the ??? type](./tickets/021-unknown-type-presence.md): types gain `lastGeneration` ([section 9.1](#91-the-chart-and-)).
4. [Settle where Z-A learnsets come from](./tickets/036-za-learnset-source.md): the mod's learnsets are read only for presence ([section 6](#6-presence)).
5. [Settle the gap row check](./tickets/037-gap-row-check.md): no build check, and ticket 014 reconciles by hand ([section 13](#13-gaps)).

## Appendix A: check inventory

Copied from [the check inventory](./assets/012-check-inventory.md), which was written before the rulings in [section 12.2](#122-rulings-on-conflicting-checks). The rulings win. Rows changed by the 2026-12-02 decisions are rewritten here and name the ticket, and the inventory asset keeps the old text. The numbers after each ticket name are ticket numbers on this map. A bare number such as 019, 020, 021, 036 or 037 in a rewritten row is a ticket too.

Built from the `## Answer` sections of tickets 003, 004, 005, 006, 007, 008, 009, 010, 016, 017 and the map Notes. Ticket names: 003 = "Define the history key and vocabulary", 004 = "Decide source authority for historical values", 005 = "Model what exists in each game", 006 = "Represent mechanics that did not exist yet", 007 = "Choose which fields carry history", 008 = "Decide how evolutions work per game" (Model how evolutions changed), 009 = "Decide how wild held items ship", 010 = "Choose the storage layout for history", 016 = "Decide the shape of Shadow moves and the Shadow type", 017 = "Map history fields to the mechanics that govern them".

Kinds: build check | golden/regression | exception file | build report | docs | release tooling.

### A. History overlays and canonical form

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 1 | The build fails on an overlay for an entity that is absent in that version group (overlays are held only by present or `unknown` entities). | build check | Choose the storage layout for history | `species/{id}.json`, move/ability/item `{id}.json`, `types.json` (embedded `history`) |
| 2 | The build fails when an overlay holds a field deep-equal to its snapshot value, markers and their notes included (canonical form, 020); an empty overlay and an all-empty `history` must be omitted. | build check | Choose the storage layout for history | embedded `history` |
| 3 | The build fails when an overlay field lacks the `@history` TSDoc tag; the closed list of history fields is read from the record types. A tagged field no overlay uses does not fail. | build check | Choose which fields carry history | record types (TSDoc) |
| 4 | The build fails when a history field lacks the `@mechanic` TSDoc tag (governors and scope: field, part, shape, or `none`), and checks the 017 mapping table against the tags. | build check | Map history fields to the mechanics that govern them | record types (TSDoc) |
| 5 | Superseded by 020: there are no reserved overlay keys. The build fails on a marker anywhere its field type does not list `Missing`. | build check | Choose the storage layout for history | record types |
| 6 | Superseded by 020: each overlay field is one value or one marker. `none-in-this-game` may sit only on an optional field the snapshot has. | build check | Choose the storage layout for history | embedded `history` |
| 7 | Overlays never chain and each replaces the whole value; per-era effect text is written into every group of its generation (no dedupe). | build check | Define the history key and vocabulary; Choose the storage layout for history | embedded `history` |
| 8 | Rule 1 of 006, read per 019 and 020 (a `did-not-exist` marker exactly when a whole-field governor is absent), is checked on the resolved value of each entity; the mechanic markers and group-wide `no-source` markers are written out in every affected overlay and checked against the mechanics record. | build check | Represent mechanics that did not exist yet; Map history fields to the mechanics that govern them; Choose the storage layout for history | embedded `history`, `tables/mechanics.json` |
| 9 | No history value is `null`, at the top level or in an overlay (020). A snapshot field whose governor is absent in scarlet-violet (item `naturalGift`) holds a `did-not-exist` marker. | build check | Choose the storage layout for history; Map history fields to the mechanics that govern them | top-level records, rebuild spec 13.5 |
| 10 | Value granularity: each (history field, version group) is `version-group` only when a group-specific source has at least one row or override for the field there, else `generation`; `granularity` lists only the `version-group` entries keyed `kind.field` or `presence.kind` (e.g. `move.power`, `presence.items`). | build check | Define the history key and vocabulary; Choose the storage layout for history | `version-groups.json` (`granularity`) |
| 11 | A PokeAPI `movechange` effect-chance difference replaces the whole `statChanges` or `ailments` value; if the chance could belong to either, the build fails as a history conflict until an exceptions entry says which. | build check | Choose which fields carry history | `exceptions/history-conflicts.json` |
| 12 | A text redaction entry (key: entity type, ID, field) removes the field from the snapshot and every overlay of that entity; the validator accepts the absence everywhere, and no marker takes its place. | build check | Choose which fields carry history | existing text redaction file (not named) |
| 13 | The build never applies `gen9predlc`, `gen9dlc1`, `gen8dlc1`; no conflict check reads them and no exceptions entry cites them. | build check | Choose which fields carry history | none |
| 14 | The build asserts the per-group Gen 1 and 2 type chart lacks keys of absent types (Dark, Steel, Fairy) and strips the Fairy key `Dex.forGen(3\|4\|5)` leaks into `damageTaken`. | golden/regression | Map history fields to the mechanics that govern them | `types.json` |
| 15 | Largest history-bearing files are listed in the build report; a file over 1 MB fails the build; estimates to be measured: rosters about 2.4 MB for 32 files, overlays 2 to 2.5 MB, under 5 MB total, about 69 MB on a 64.3 MB baseline plus a rough 1 to 4 MB of markers (020), under the 100 MB cap, 32 new files. | build report | Choose the storage layout for history | build report |
| 16 | Per-era text sizes to check: 311 moves, 107 abilities, 65 items with older text, 1,003 distinct older texts, about 317k chars (about 1.6 MB raw written per group); PokeAPI effect-change prose (`abilitychange` 52, `moveeffectchange` 28) must not ship. | golden/regression | Choose which fields carry history | build report |
| 17 | Documentation: schema reference shows `@history`, says effect text has `generation` granularity (no patch date), says move `flags` stay raw `@pkmn` flags per generation (`bite` before Strong Jaw not stripped), says gimmick fields (`gimmick`, `zMove`, `maxMove`, `zCrystal`, `gmaxForme`) are current-only and apply only where the gimmick's moves are present, and notes the type ID `unknown` is unrelated to the presence state `unknown`. | docs | Choose which fields carry history; Map history fields to the mechanics that govern them | schema reference |
| 18 | The docs list, per side game, which fields are taken from the generation base (so readers know they are inferred). | docs | Decide source authority for historical values | docs table (name not given) |
| 19 | Docs and spec amendments: rebuild spec 13.2 (`presence/` folder, embedded `history`), 13.5 (markers, no history `null`), 13.6 (size estimate); ADR 0002 and `CONTEXT.md` terms (Generation overlay removed; History field, Version group overlay, Generation value, Reference group, Value granularity, Side game, DLC group added; Snapshot, Game, Version group redefined; Presence, Absence reason, Presence coverage, Mechanic, Mechanic state, No source, Governor, Presence roster, None in this game, Missing marker, Did not exist, Manual fill file, Shadow move, Wild held item, Held item coverage). | docs | Define the history key and vocabulary; Choose the storage layout for history; others | `docs/adr/0002-history-keyed-by-version-group.md`, `CONTEXT.md`, rebuild spec |

### B. Presence rosters

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 20 | The build fails when an entity is present in a group whose generation is earlier than its `introducedIn` (the forme's, not the species'); an entity with no `introducedIn` is never `future`. | build check | Model what exists in each game | `presence/{vg}.json` |
| 21 | The `availability` check is exact, no exception list: `availability` is `standard` or `unobtainable` exactly when the entity is present in scarlet-violet, and the unobtainable mark matches; `Gigantamax` maps to `past`. | build check | Model what exists in each game | `availability` field |
| 22 | In each non-reference group that takes the generation value and has PokeAPI learnset rows of its own, a forme present by generation value with no learnset row there fails the build until listed in `exceptions/presence-unknown.json` as unknown, or as present or absent with a citation. A present entry that excuses this check is not stale. DLC groups are checked via the base game. Never runs at reference groups (scarlet-violet) which have no presence-unknown entries. | build check | Model what exists in each game | `exceptions/presence-unknown.json` |
| 23 | Known case for check 22: Giratina-Origin, Shaymin-Sky and the five Rotom appliance formes (debut in Platinum) and spiky-eared Pichu (debut in HeartGold-SoulSilver) read `absent` in Diamond-Pearl, which has no sub-mod, through the debut-group rule with no `presence-unknown.json` entry (074). A regression test pins the eight. | golden/regression | Model what exists in each game | `presence/diamond-pearl.json` |
| 24 | `exceptions/presence-unknown.json` can make one (entity, group) read `unknown` with a reason, or `present` or `absent` with a citation token (section 6, 068); formes with no learnset rows anywhere are a gap row, which no build check requires (037). | exception file | Model what exists in each game | `exceptions/presence-unknown.json`, `gaps.md` |
| 105 | The release-order constant names every version group exactly once, or the build fails; a new PokeAPI group cannot skip the debut-group rule (section 6, 074). | build check | Derive forme absence from PokeAPI's form introduction group | `scripts/history/groups.ts` |
| 106 | A forme the debut-group rule makes absent in a group fails the build when a PokeAPI learnset row in that group names it directly, unless a cited `present` entry covers the cell (section 6, 074). | build check | Derive forme absence from PokeAPI's form introduction group | `presence/{vg}.json` |
| 107 | Every Shadow move in a `shadowPokemon` row is present in that row's game. | build check | Decide whether the 17 Shadow moves other than Shadow Rush leave Colosseum's roster | `presence/colosseum.json`, `presence/xd.json` |
| 25 | Presence coverage per (entity kind, group) must be `sourced` (naming source and scope) or `not-in-sources`, in a cited table like Pokédex coverage (`partial` per ruling 2). Build tickets add a `gaps.md` row for every unknown cell or entry, and no build check requires it (037). | build check | Model what exists in each game | coverage table (name not given) |
| 26 | Today's `not-in-sources` cells to confirm: species, formes and moves other than Shadow moves in Colosseum and XD; items in Colosseum, XD, Mega Dimension, Let's Go, Legends: Arceus and Z-A; non-battle items in Brilliant Diamond-Shining Pearl. | golden/regression | Model what exists in each game | coverage table |
| 27 | Where `@pkmn` and PokeAPI both have an item and disagree on presence, the conflict goes through the history-conflict gate with field `presence`; PokeAPI-only items use `itemgameindex` at `generation` granularity. | exception file | Model what exists in each game | `exceptions/history-conflicts.json` |
| 28 | Two entities that would take one ID fail the build; old-only entities follow the ID rule with crosswalk entries for `@pkmn`-only rows; IDs never carry a generation or game. | build check | Model what exists in each game | `crosswalk/item-pkmn-only.json` |
| 29 | Each DLC group's roster is byte-equal to its base game's roster; the build checks the equality (Sword-Shield, The Isle of Armor, The Crown Tundra share one roster). | build check | Choose the storage layout for history; Model what exists in each game | `presence/{vg}.json` |
| 30 | A roster has no key for a kind whose coverage is `not-in-sources` and has a key for every `sourced` or `partial` kind; `unknown` lists only presence-unknown entries and entities outside a partial source's scope; IDs sorted; `present` includes unobtainable IDs. | build check | Choose the storage layout for history | `presence/{vg}.json` (one per version group, 32 files) |
| 31 | The Shadow type is present exactly where a Shadow-type move is present (build checks it); Shadow moves and the Shadow type are present only in Colosseum and XD, and each of the two has exactly the Shadow moves of its move list, which the Bulbapedia page must match. | build check | Decide the shape of Shadow moves and the Shadow type; Model what exists in each game | `presence/colosseum.json`, `presence/xd.json` (names implied) |
| 32 | Type record `???` with ID `unknown` has `introducedIn` 2 and `lastGeneration` 4, so it is present in Gens 2 to 4, matching `@pkmn/data`, and absent after (021); it is never an attacking key in any `damageTaken`. Types and natures are present from their `introducedIn` generation on, and a type only through `lastGeneration` where set. | golden/regression | Map history fields to the mechanics that govern them; Model what exists in each game | `types.json` |
| 33 | Presence roster sizes to report: about 5,000 IDs (about 1,500 formes, 950 moves, 310 abilities, 2,236 items) at about 15 bytes each, 70 to 80 KB per group. | build report | Choose the storage layout for history | build report |
| 34 | Gap rows: appearances carry no presence (gap row); Colosseum and XD moves other than Shadow moves read `unknown`. Build tickets add the rows, and no build check requires them (037). | docs | Model what exists in each game | `assets/gaps.md` |

### C. Mechanics record

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 35 | `tables/mechanics.json` has one explicit row for every one of the 32 version groups with every key (no row inherits from another; red-green-japan and blue-japan have their own Gen 1 rows); keys are a closed list, adding one is a schema change. | build check | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 36 | Key values: `abilities`, `hiddenAbilities`, `natures`, `heldItems` take `present \| absent \| not-in-sources`; `specialStat` takes `split \| combined \| not-in-sources`; `moveCategory` takes `per-move \| by-type \| not-in-sources`. | build check | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 37 | Every row has `source` (allowed source name), `check` (id of the build check proving it), `reason`, `added`; a row that cannot be cited is `not-in-sources`; pret and PKHeX only corroborate. | build check | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 38 | Validation 1: a field holds a `did-not-exist` marker exactly when a whole-field governing mechanic is `absent` in that group; the part governor marks `abilities.H` (019, 020). | build check | Represent mechanics that did not exist yet | embedded `history` |
| 39 | Superseded by 020: validation 2 has nothing to check, since a field holds one value or one marker. | build check | Represent mechanics that did not exist yet | embedded `history` |
| 40 | Superseded by 037: no build check. The report of ticket 014 reconciles `gaps.md` with the build report by hand, including that an `absent` row has no gap row. | build report | Represent mechanics that did not exist yet | `assets/gaps.md`, `tables/mechanics.json` |
| 41 | Validation 4: `spa === spd` on every forme in a `combined` group (Gen 1 stat table stays six keys, no `spc`, no `spd: null`). | build check | Represent mechanics that did not exist yet | `species/{id}.json` |
| 42 | Validation 5: in a `by-type` group every damaging move of one type has the same category in the shipped values (checked against `@pkmn`; no curated type-class table); the check skips the Shadow type. | build check | Represent mechanics that did not exist yet; Decide the shape of Shadow moves and the Shadow type | move files |
| 43 | Validation 6: an `absent` mechanic means no entities of its kind (abilities, natures) are present in that group, checked against the presence output. | build check | Represent mechanics that did not exist yet | `presence/{vg}.json` |
| 44 | Validation 7: each cited row's check holds, e.g. no forme has an H slot in a Gen 3 or 4 group, and some forme has one in every group where `hiddenAbilities` is `present`. | build check | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 45 | Expected `abilities` rows: `absent` for red-blue, yellow, red-green-japan, blue-japan, gold-silver, crystal, lets-go-pikachu-lets-go-eevee; `not-in-sources` for legends-arceus, legends-za, mega-dimension; evidence `Dex.forGen(1\|2)` has only the placeholder ability, Let's Go mod `Scripts.init()` sets "No Ability". | golden/regression | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 46 | Expected `hiddenAbilities` rows: `absent` where `abilities` is absent plus all Gen 3 and 4 groups (Colosseum and XD included); `not-in-sources` where `abilities` is; `present` from Gen 5 on (BDSP and Champions included). | golden/regression | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 47 | Expected `natures` rows: `absent` for the six Gen 1 and 2 groups (every nature is `Future` in `Dex.forGen(1\|2)`). Let's Go natures `present`, cited by the Gen 7 base check. | golden/regression | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 48 | Expected `heldItems` rows: `absent` for the four Gen 1 groups; `not-in-sources` for lets-go-pikachu-lets-go-eevee, legends-arceus, legends-za, mega-dimension; evidence: only balls and evolution stones are standard in `Dex.forGen(1)`, Leftovers is `Future`. | golden/regression | Represent mechanics that did not exist yet | `tables/mechanics.json` |
| 49 | Expected `specialStat` `combined` for the four Gen 1 groups; expected `moveCategory` `by-type` for every Gen 1 to 3 group, Colosseum and XD included (Crunch and Thunder Punch special in Gen 3, physical in Gen 4); Colosseum and XD `moveCategory` reasons get the Shadow exception. | golden/regression | Represent mechanics that did not exist yet; Decide the shape of Shadow moves and the Shadow type | `tables/mechanics.json` |
| 50 | Leak rule: the build strips `@pkmn` values that leak later features (abilities in Gens 1 and 2, H slot before Gen 5, natures in Gens 1 and 2) driven by the mechanics table; a leak explained by neither a mechanics row, a simulator-devices row, nor the absence of an entity a governor names fails the build; "drop anything `Future`" is not used. | build check | Represent mechanics that did not exist yet; Map history fields to the mechanics that govern them | `tables/mechanics.json`, simulator-devices table |
| 51 | `heldItems: absent` means no wild held entries may exist for that group's games. | build check | Represent mechanics that did not exist yet | `Forme.heldItems`, `tables/mechanics.json` |
| 52 | New key `breeding` (`present \| absent \| not-in-sources`): `absent` for red-blue, yellow, red-green-japan, blue-japan; `not-in-sources` for Colosseum, XD, Let's Go, Legends: Arceus, Legends: Z-A, Mega Dimension; `present` elsewhere. Check runs both ways: Gen 1 has 0 of 151 species with an egg learn source in `@pkmn` and 0 egg-method rows in PokeAPI (of 8,280 learn rows in red-blue and yellow); every Gen 2 and later mainline generation has some (Gen 2: 105 of 251 species, 478 PokeAPI rows in gold-silver). `eggGroups` holds `did-not-exist` in Gen 1 and `no-source` where `not-in-sources`. | build check | Map history fields to the mechanics that govern them | `tables/mechanics.json` |
| 53 | New key `effortYield` (`present \| not-in-sources`, no `absent`): `not-in-sources` for the six Gen 1 and 2 groups plus Let's Go, Legends: Arceus, Legends: Z-A, Mega Dimension; `present` elsewhere, with PokeAPI `pokemonstatpast` resolution (27 nonzero rows, `generation_id` 3, 5, 6, 7, 8; Gen 4 takes a forme's Gen 5 row; Gen 9 and rowless formes take `pokemonstats`); check that some forme has a nonzero yield in every `present` group; the 151 Gen 1 `special` rows with effort 0 are not a yield. | build check | Map history fields to the mechanics that govern them | `tables/mechanics.json` |
| 54 | Type presence check: every type a history value names (forme `types`, move `type`, `naturalGift.type`) and every `damageTaken` key must be present in that group, and `damageTaken` keys are exactly the attacking types present, each holding a multiplier or a marker, else build fails. | build check | Map history fields to the mechanics that govern them | `types.json`, embedded `history` |
| 55 | Item `fling` holds `did-not-exist` where the move Fling is absent and `naturalGift` does where Natural Gift is absent, from presence output (strips `@pkmn` `fling` in Gens 1 to 3 on 5, 46, 93 items; `naturalGift` in Gens 2, 3, 8, 9 on 10, 42, 53, 53 items); shipped `naturalGift` in Gen 4 to 7 overlays on 64, 64, 67, 67 items. Gen 7 includes the 12 berries presence marks `unobtainable`, which are present; the earlier figure of 55 left them out. | golden/regression | Map history fields to the mechanics that govern them | item files |
| 56 | Type chart golden cases from PokeAPI `typeefficacypast` (six rows): Gen 1 Poison and Bug super effective on each other, Ghost on Psychic 0x, Ice on Fire 1x; Steel resists Ghost and Dark Gen 2 to 5; `@pkmn/data` Gen 1 gives 2, 2, 0, 1 where Gen 2 gives 1, 0.5, 2, 0.5 and Gen 5 gives Steel 0.5 where Gen 6 gives 1; compared at reference groups as the 004 conflict check. | golden/regression | Map history fields to the mechanics that govern them | `types.json` |
| 57 | Docs: `docs/limitations.md` gains Legends: Arceus styles, effort levels, frostbite and drowsy, Z-A move cooldowns, Let's Go awakening values (also gap rows), and the Champions stat formula (limitations only, not a gap). Gap rows added: held items (4 games), gender (Gen 1), breeding, EV yield by game, game-only mechanics; existing abilities row retitled to include hidden abilities; breeding row drops Gen 1; EV row names `effortYield` rows. | docs | Represent mechanics that did not exist yet; Map history fields to the mechanics that govern them | `docs/limitations.md`, `assets/gaps.md` |
| 58 | `version-groups.json` records gain `mechanics` (states only, citations stay in `tables/mechanics.json` and the build report). | build report | Choose the storage layout for history | `version-groups.json`, build report |

### D. Evolutions

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 59 | `evolution` joins the mechanics keys (`present \| absent \| not-in-sources`); every main-series group `present`, cited by a build check that `Dex.forGen(n)` has species with a `prevo` (fails if a generation loses its evolving species); Let's Go, BDSP, Legends: Arceus, Z-A, Mega Dimension, Colosseum, XD take `present`; Champions is `not-in-sources` and its `reason` says it is a battle-only game known to lack evolution. | build check | Decide how evolutions work per game | `tables/mechanics.json` |
| 60 | If a mod drops an edge for a group but a PokeAPI method on it is recorded in that group, the build fails until excused in `exceptions/history-conflicts.json`. | build check | Decide how evolutions work per game | `exceptions/history-conflicts.json` |
| 61 | A method recorded in a group whose item, move or ability is `absent` in that group fails the build until excused; an `unknown` reference passes. | build check | Decide how evolutions work per game | `exceptions/history-conflicts.json` |
| 62 | `exceptions/evolution-source-errors.json` lists PokeAPI evolution rows known to be wrong, keyed by the exact row (edge, event, conditions, version group) with reason and upstream issue link; a listed row is removed and never replaced; the build fails if a listed row no longer exists upstream. First entry: Feebas to Milotic trade tagged BDSP (raw `held_item_id` 537 Meteorite; black-white row has Prism Scale 580); file the error with PokeAPI. | exception file | Decide how evolutions work per game | `exceptions/evolution-source-errors.json` |
| 63 | Regression cases 008 hands to 012: Feebas in ORAS (both methods, only beauty recorded), Feebas in BDSP (row dropped, Prism Scale trade `recorded: false`), Leafeon in Sword and Shield, Alolan Raichu (default, no Scarlet and Violet claim), Champions (every edge `unknown`). | golden/regression | Decide how evolutions work per game | evolution golden cases |
| 64 | Kept rebuild checks: every evolution has a default method, and default edges are cross-checked against `@pkmn` `prevo` (using `isDefault`). | build check | Decide how evolutions work per game | `evolution-chains/{root}.json` |
| 65 | Renames: `versionGroups` becomes `recordedIn`, `current` becomes `isDefault`; new per-edge `absentIn: [vg]` list (groups where a source says the edge does not exist); per-group lookup derived (status: mechanic, then forme presence, then mod pruning) with per-method `recorded: boolean`. | docs | Decide how evolutions work per game; Choose the storage layout for history | `evolution-chains/{root}.json`, schema reference |
| 66 | Facts to confirm in report: 549 shipped evolutions, 653 methods, 643 carry one tag, 53 methods tagged `scarlet-violet`. | build report | Decide how evolutions work per game | build report |
| 67 | Gap row "Full list of evolutions that work per game" covers every version group (Scarlet and Violet included); the Colosseum and XD "Evolution list" row stays. | docs | Decide how evolutions work per game | `assets/gaps.md` |

### E. Held items

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 68 | `tables/held-item-coverage.json` has exactly one row for every game in the games list (check 1). | build check | Decide how wild held items ship | `tables/held-item-coverage.json` |
| 69 | Rows exist only for `present` games, and every `present` game has at least one row (check 2). | build check | Decide how wild held items ship | `tables/held-item-coverage.json`, `Forme.heldItems` |
| 70 | A game is `absent` exactly when its version group's mechanics `heldItems` is `absent`; mismatch fails the build and names both files, neither overrides (check 3). | build check | Decide how wild held items ship | `tables/held-item-coverage.json`, `tables/mechanics.json` |
| 71 | After crosswalk resolution (forme, item, game) is unique, `rarity` is an integer from 1 to 100 (not pinned to {1, 5, 50, 100}), and one forme's rarities in one game sum to at most 100 (check 4). | build check | Decide how wild held items ship | `Forme.heldItems` |
| 72 | A held item that resolves to `drop` or `unresolved` fails the build (today dropped silently); mapped items (`pretty-wing` to `pretty-feather`) are counted in the build report (check 5). | build check | Decide how wild held items ship | crosswalk, build report |
| 73 | Rows on a PokeAPI Pokémon the crosswalk drops are allowed only when each (item, game, rarity) also sits on a kept forme of the same species; the build report counts them; any other dropped row fails. Today the six Minior colour meteors (Star Piece 5 in Sun, Moon, Ultra Sun, Ultra Moon, same as `minior-red-meteor` to `minior-meteor`) pass (check 6). | build check | Decide how wild held items ship | crosswalk, build report |
| 74 | Expected coverage counts: 24 `present`, 6 `absent` (red, blue, yellow, red-japan, green-japan, blue-japan), 23 `not-in-sources` (gold, silver, crystal, both Let's Go, sword, shield, four Sword-Shield DLC games, brilliant-diamond, shining-pearl, legends-arceus, scarlet, violet, four Scarlet-Violet DLC games, legends-za, mega-dimension, champions); source facts: 5,448 rows over 452 PokeAPI Pokémon and 119 items in 24 of 53 games; Diamond and Pearl differ by 6 rows each (Electirizer 50/5, Magmarizer). | golden/regression | Decide how wild held items ship | `tables/held-item-coverage.json` |
| 75 | Row fields: `game`, `status`, `source` (`pokeapi:pokemonitem` / `mechanics` / sources checked), `reason` (required unless `present`), optional `notes: { note, cite }[]`, `added`; Colosseum (14 rows) and XD (21 rows) notes cite only PokeAPI `pokemonitem` (all rarity 100, wild or snagged not stated). | exception file | Decide how wild held items ship | `tables/held-item-coverage.json` |
| 76 | Docs: `Forme.heldItems` doc rewritten; gap row naming the 23 `not-in-sources` games supersedes the two older wild held items rows (left for the final gap report to drop). `heldItemCoverage` stays per game on `games.json` beside `encounterCoverage`. | docs | Decide how wild held items ship; Choose the storage layout for history | `assets/gaps.md`, `games.json` |

### F. Shadow

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 77 | Build assertion: fail on any PokeAPI move with id over 10000 that is not one of the 18 Shadow moves (ids 10001 to 10018); the `shadow` type drop and the "move id > 10000" drop predicate are removed from the crosswalk; the two-entities-one-ID check still applies. | build check | Decide the shape of Shadow moves and the Shadow type | crosswalk |
| 78 | `tables/pokeapi-move-targets.json` maps `selected-pokemon` to `normal`, `opponents-field` to `foeSide`, `entire-field` to `all`, each row citing the Gen 3 agreement share; build checks the mapped value is the strict majority (evidence: `opponents-field` 4 of 4 `foeSide`, `entire-field` 20 of 20 `all`, `selected-pokemon` `normal` 594 of 620 and 233 of 245 in Gen 3). | build check | Decide the shape of Shadow moves and the Shadow type | `tables/pokeapi-move-targets.json` |
| 79 | Build checks the reading "null accuracy = `always`" against moves both sources have. | build check | Decide the shape of Shadow moves and the Shadow type | Shadow move records |
| 80 | Shadow move records: `ShadowMove` types `num`, `pp`, `flags`, `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko` as markers and the gimmick fields as `?: never`; `ShadowType` types `damageTaken` as a marker (020); type unions narrow on `type === 'shadow'` / `id === 'shadow'`; `availability` is `past` (meets the exact scarlet-violet check). | build check | Decide the shape of Shadow moves and the Shadow type | record types |
| 81 | Shadow records hold `no-source` markers at the top level for `num`, `pp`, `flags`, `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko` on Shadow moves and `damageTaken` on the Shadow type, and the Colosseum and XD overlays write nothing for them (020); Shadow values ship at `generation` granularity from PokeAPI (the one case where the snapshot comes from PokeAPI). | golden/regression | Decide the shape of Shadow moves and the Shadow type | Shadow records |
| 82 | Type chart rule: in Colosseum and XD every other present type (`???` included) holds a `no-source` marker at `damageTaken.shadow`; the `???` neutral chart covers only attacking types `@pkmn` has; each present attacking type is a key. | golden/regression | Decide the shape of Shadow moves and the Shadow type; Map history fields to the mechanics that govern them | `types.json` (Colosseum/XD overlays) |
| 83 | Shadow facts to confirm: 18 moves (5 physical, 7 special, 6 status), ids 10001 to 10018, generation 3, priority 0, PP null on all, power null on Shadow Half and the status moves, accuracy null on Hold, Shed, Sky; type `shadow` id 10002 generation 3 with no efficacy rows; no Shadow move name collides with an `@pkmn` move ID. | golden/regression | Decide the shape of Shadow moves and the Shadow type | Shadow move records |
| 84 | Docs: schema reference says the by-type check skips the Shadow type; gap rows: Shadow PP row rewritten (PP, flags, structured effects, effect chance, Shadow type effectiveness both directions) plus four new rows (which Shadow moves each game has, per-game values, which Pokémon know which Shadow moves, Shadow Pokémon per game with Hyper Mode and purification); Shadow build goes to task tickets from 013. | docs | Decide the shape of Shadow moves and the Shadow type | `assets/gaps.md`, schema reference |

### G. Sources and conflicts

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 85 | At every reference group the build compares the PokeAPI value with the `@pkmn` value and each mod with the PokeAPI difference; any disagreement is an `error` unless excused. Key is `entity:field:version-group`, reason names the winning source and evidence. | build check | Decide source authority for historical values | `exceptions/history-conflicts.json` |
| 86 | Known conflict entries (all `@pkmn` wins): PP of Recover, Soft-Boiled, Rest, Milk Drink, Slack Off, Roost, Shore Up (PokeAPI lacks SV rows; PKHeX, pret); Mind Reader PP 5; Struggle Gen 1 PP 10; Take Heart SV PP 15; Cryogonal Gen 5 and 6 Attack and Defense; Gen 8 power of Grassy Glide, Wicked Blow, Glacial Lance (reason must say Showdown alone); Gen 8 power of Luster Purge (reason cites `veekun/pokedex` as a check, not Showdown alone). | exception file | Decide source authority for historical values | `exceptions/history-conflicts.json` |
| 87 | Entries resting on single-source mods carry a "single source" note: `gen1jpn` (Blizzard 30% freeze, Swift 100 accuracy) applies to `red-green-japan` only; `blue-japan` takes the Gen 1 base and its Blizzard and Swift values go on the gap list. | exception file | Decide source authority for historical values | `exceptions/history-conflicts.json`, `assets/gaps.md` |
| 88 | Simulator-devices closed table (field, what `@pkmn` holds, what ships, cited source): Bide Gen 1 `???` ships as Normal; `accuracy: true`, `null`, `100` normalised by one transform rule; `???` empty `{}` neutral normalisation; the build fails on any device-shaped `@pkmn` value missing from the table (`???` type, `accuracy: true`, `Future` entry); no heuristic detection. | build check | Decide source authority for historical values; Map history fields to the mechanics that govern them | simulator-devices table (name not given) |
| 89 | Minior's stats are not a conflict (crosswalk handles the forme mapping); per group, the set of formes marked `hiddenAbilityUnreleased: true` equals the set whose resolved `@pkmn` entry has `unreleasedHidden: true` plus the keys of `exceptions/unreleased-hidden.json`, each with an H ability in the slot, and a flag value other than `true`, `false` or absent fails the build (section 2.1 rule 6); the field is left out (never `false`) otherwise and holds `did-not-exist` where `hiddenAbilities` is absent. | golden/regression | Decide source authority for historical values; Choose which fields carry history; Map history fields to the mechanics that govern them | `species/{id}.json` |
| 90 | Ability numbers come from PokeAPI (`@pkmn` gives Tablets of Ruin and Beads of Ruin both as 284); `@pkmn` decides only presence and slot. | golden/regression | Decide source authority for historical values | ability files |
| 91 | Side-game values known to differ and unsupplied hold `no-source` markers and go on the gap list, never filled from base: Legends: Arceus and Z-A move `power`, `accuracy`, `pp` and effects (020), Meditite and Medicham Attack in Z-A, Growth's type in Z-A, abilities in Legends: Arceus and Z-A; Let's Go abilities hold `did-not-exist`. | build report | Decide source authority for historical values | `assets/gaps.md` |
| 92 | Release/dependency requirements: add `@pkmn/mods` and `@pkmn/sim` as devDependencies (zero runtime deps kept); pin every `@pkmn` package to exactly 0.10.15 (Champions 349 formes, 231 species); the move lands as its own task before history work with a reviewed diff of output and a recorded reason for each changed value; `@pkmn/types` goes 4 to 5. | release tooling | Decide source authority for historical values | `package.json`, lockfile |
| 93 | Upstream Showdown allowed only for `gen9legends`: files fetched at a pinned commit into the source cache, recorded in the source manifest, parsed as data, never executed; its learnsets are read only for presence (036); a package-shipped mod wins; npm `pokemon-showdown` not used. | release tooling | Decide source authority for historical values | source manifest, source cache |
| 94 | Source manifest dates the Champions mod (0.10.15) and states Champions is a live game; pret and PKHeX cited in exception reasons and research, nothing copied into the repo; ADR 0005 also lets them supply values as numbers and ids. | build report | Decide source authority for historical values | source manifest |
| 95 | Measured counts to re-run on 0.10.15 (measured on 0.10.11). **Unit ([095](./tickets/095-pin-appendix-a-difference-baseline.md)), recovered because the measuring scripts are lost:** a count is of (record, generation) pairs for Gens 1 to 8 where the record exists in that generation (`@pkmn/data` `Generations`) and its value differs from the Gen 9 value of the same ID. It is not distinct records, and not changes between consecutive version groups, which is the unit of the build report's Changes column; [the comparison](./assets/095-baseline-unit.md) shows why the two differ. That rule reproduces egg groups, types, target, priority and Fling exactly and the others to within about 5 percent, except flags and move type, whose original rule is not recovered; item `price` counts PokeAPI rows per (item, version group), not generations. Counts: move power differs for 336 moves, flags 321, PP 153, accuracy 144, type 132, category 127, target 38, priority 37; species abilities 1,355, base stats 338, types 85, egg groups 44; Natural Gift 171, Fling 3; item `price` 291 rows for 24 items. | golden/regression | Choose which fields carry history | build report |
| 96 | Item `price?: { buy?: number; sell: number }` from PokeAPI `itemprice` (Pokédollars only); `buy` absent where `purchase_price` null; `sell` 0 kept; snapshot takes the scarlet-violet row, 10 items (Master Ball and nine Apricorn or Beast balls) have no snapshot price; a group with no row never takes the snapshot's price and holds `no-source` where the snapshot has one. `eggGroups` history from `@pkmn` per generation, compared with PokeAPI at reference groups. | golden/regression | Choose which fields carry history | item files, species files |
| 97 | Gap rows added/obsoleted: hatch cycle history, bag pocket per game, names as spelled in older games, effect text splits inside a generation (Emerald and Platinum); obsolete rows to drop in the final gap report: "Effect text changes after Black/White", "Structured effect-change prose after Black/White", and the four in-game text rows. | docs | Choose which fields carry history | `assets/gaps.md` |

### H. Schema version

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 98 | `schemaVersion` goes from 1 to 2 once, in the build ticket that ships history, covering embedded history, evolution renames, missing markers, `lastGeneration` and new version-group and game fields; the package moves to the next 0.x minor; no history coverage flag in `meta.json` (new client fails loudly on an old mirror). | release tooling | Choose the storage layout for history | `meta.json`, `package.json`, changelog |
| 99 | `version-groups.json` gains `mechanics`, `presenceCoverage` (`{ formes, moves, abilities, items }`, each `sourced \| partial \| not-in-sources`) and `granularity`; `games.json` keeps `heldItemCoverage`. | build check | Choose the storage layout for history | `version-groups.json`, `games.json` |
| 100 | Any per-group index (ticket 011) must be generated, under `indexes/`, keyed by version group, sparse against snapshot `index.json`, never a source of truth; no index file in 010. | build check | Choose the storage layout for history | `indexes/` |
| 101 | Open problems from the last map, to fix before any release (no decision needed, own commits): (a) encounter coverage table omits 11 games with no data; (b) changelog says `renames.json` maps old IDs but it is empty; (c) `release.yml` publishes with provenance from a private repo, expected to fail, untested. | release tooling | Map Notes ("open problems from the last map") | encounter coverage table, `CHANGELOG`, `renames.json`, `.github/workflows/release.yml` |

### I. Sizes

| # | check | kind | source ticket | files touched |
|---|---|---|---|---|
| 102 | Every file stays under 1 MB (a file over 1 MB fails the build; fix is a later layout change, no sidecar file); total under the 100 MB cap; research baseline 64.3 MB tree, expected about 69 MB plus a rough 1 to 4 MB of markers (020). | build check | Choose the storage layout for history | all data files |
| 103 | Build report lists the largest history-bearing files and measures the estimates (rosters 70 to 80 KB per group, about 2.4 MB for 32 files; overlays 2 to 2.5 MB; research's 8 KB largest sparse overlay per generation set) and the bytes the markers take. | build report | Choose the storage layout for history | build report |
| 104 | A DLC group has 0 PokeAPI learnset rows, and each of its machines (number, item, move) is in the table of the group it expands (checks `dlc-learnsets`, `dlc-machines`). | build check | Decide whether Mega Dimension serves the Z-A learnsets | `version-groups.json` `expansionOf` |

