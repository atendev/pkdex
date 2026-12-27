---
type: grilling
blocked_by: [013-assemble-the-spec]
claimed_by:
assets: []
---

# Settle which fields a view may be missing

## Question

[Prototype asking the client about a game](./011-client-api-for-games.md) makes a view field optional only when its governor can be `not-in-sources` or it is an optional field that can be `unset`, and the build fails if `unsourced` names any other field. [Decide source authority for historical values](./004-source-authority-and-conflicts.md) and [Represent mechanics that did not exist yet](./006-missing-mechanics.md) require unsourced values in required fields with no such governor: Legends: Arceus and Z-A move values as a whole (`pp` has no governor), Growth's type in Z-A, and Meditite and Medicham Attack in Z-A (`baseStats`, whose governor is a shape).

Settle which fields the view types make optional and what the check allows. Settle also whether one unsourced stat drops all of `baseStats` or the key path allowlist of [Decide validation and release checks for history](./012-validation-and-release-checks.md) grows.

## Answer

The user decided this in an interview on 2026-12-02. The decision goes beyond the view: it changes how every missing value is written.

### The missing marker

- A static object sits in the raw JSON where the value belongs, readable without the pkdex library: `{"missing": "<code>", "note": "<plain sentence>"}`.
- There are three codes. `no-source`: no source supplies the value. `did-not-exist`: the mechanic or thing did not exist in that game. It replaces the history `null`s. `none-in-this-game`: an optional field the snapshot has that has no value in that game. It replaces the `unset` list.
- The overlay keys `unsourced` and `unset` go away. Every history entry is a value or a marker.
- The marker also applies to known holes in today's top-level data, such as the fields omitted under `exceptions/absent-fields.json` because no source has them. A field that simply does not apply to an entity stays left out.
- The types list exactly which fields can hold a marker (`T | Missing`). The build fails if a marker appears anywhere else.
- The library gives back the marker and offers an `isMissing()` check, because plain JavaScript treats the object as truthy.
- Size: a rough, unmeasured estimate of 1 to 4 MB over the planned 69 MB, against the 100 MB cap. The build measures it.

### Views and known cases

- A view returns the marker, and its types list which fields can hold one.
- Meditite and Medicham in Legends: Z-A: only Attack is marked missing, nested under `baseStats.atk`. The other five stats stay. Whether Mega Medicham is affected follows the sources.
- In Legends: Arceus and Z-A the unknown move values are power, accuracy, PP and effects.

### Manual fill

- The map builds an empty manual fill file. Each entry holds the key of a missing value, the value, where it came from and the date. A filled value replaces the marker.
- Filling values is up to the user and is not part of this map. This changes the map's Gap rule and Out of scope.

[Build the history core and type history](./026-history-core.md) lands the marker. [Mark the missing values in today's data](./039-mark-todays-holes.md) applies it to the top level. [Build the manual fill file](./038-manual-fill-file.md) builds the file.

### Reason

One marker answers both questions. Any listed field can be missing, so the view needs no list of optional fields derived from governors, and one missing stat does not drop all of `baseStats`. A reader of the raw JSON sees why a value is missing without the library.

### Excluded

- Keeping history `null`s beside the `unsourced` and `unset` lists.
- Dropping all of `baseStats` for one stat, or growing the key path allowlist.
- Marking a field that does not apply to an entity.
- Filling values as part of this map.

### Supersedes

- [Represent mechanics that did not exist yet](./006-missing-mechanics.md), "Two markers, two meanings": both `null` and the `unsourced` list. Validation 1 reads with `did-not-exist`. Validation 2 has nothing left to check, since one place holds one thing. Validation 3 is superseded by [Settle the gap row check](./037-gap-row-check.md).
- [Choose the storage layout for history](./010-storage-and-schema-version.md): the overlay shape with `unsourced` and `unset`, "Reserved keys", "Three markers", "Snapshot nulls" and its exception to rebuild spec 13.5, and in "Canonical form" the rules that an `unsourced` entry is always written and that `unset` may name only a field the snapshot has.
- [Decide source authority for historical values](./004-source-authority-and-conflicts.md), rule 5: a value known to differ that no source supplies is marked, not left absent. "Legends: Arceus and Z-A move values as a whole" narrows to power, accuracy, PP and effects.
- [Choose which fields carry history](./007-history-fields.md): the explicit absent marker it asked for is this marker, and where the snapshot has a `price`, a group with no row holds it instead of leaving the value absent.
- [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md): leaving unsourced fields out of the top level and naming them in the Colosseum and XD overlays, `num` as a plain absence, the `?: never` on unsourced Shadow fields and on `ShadowType.damageTaken`, and "either a key or named unsourced" in the type chart.
- [Map history fields to the mechanics that govern them](./017-field-mechanic-mapping.md): a `null` or unsourced field under a whole-field governor, `null` `eggGroups`, `fling` and `naturalGift`, and the snapshot `naturalGift` `null`.
- [Prototype asking the client about a game](./011-client-api-for-games.md): removing `unset` and unsourced fields from a view, the `unsourced` list on view records and index rows, optional view fields derived from governors, `heldItems` as `null` or named in `unsourced`, and filters worded around unsourced fields.
- [Decide validation and release checks for history](./012-validation-and-release-checks.md): "Key paths in `unsourced`", the forms of conflicts 3, 4 and 5, the `unsourced` and `unset` enums and `| null` in overlay schemas, their place in `history:order` and the overlay key rule, the Gengar and `damageTaken.shadow` history facts, and the build report's "unsourced" section.

### Derived, not asked

These follow from the decisions above and from the other four tickets of the interview. The user did not choose them.

1. **Every former `null` becomes `did-not-exist`.** A whole-field governor reading `absent` or `future` gives it, and `not-in-sources` gives `no-source`. No history value is `null`. This keeps the old reach: scarlet-violet's `naturalGift` is a marker on every item, and `hiddenAbilityUnreleased` holds one on every present forme in a group without hidden abilities, including formes with no hidden ability. The rule for `abilities.H` is narrower, as [Reconcile the null rule with governor scopes](./019-null-rule-and-governor-scopes.md) set.
2. **A marker is a value.** Canonical form compares by deep equality, note included, so an overlay marker equal to the snapshot's is omitted. A note gives the cause and never names the game, so equal causes give equal markers. The task that lands the marker writes the sentences. `none-in-this-game` applies where the snapshot holds a value or a marker and the group has no value, as for an item with no Natural Gift data in Gen 4.
3. **Nested places replace key paths.** A marker sits inside a value only at `abilities.H`, a `damageTaken` key and `baseStats.atk`. The overlay writes the whole parent value. Another nested place needs a type change.
4. **Shadow records.** Their unsourced fields, `num` included, hold `no-source` markers at the top level, and so does `ShadowType.damageTaken`. Colosseum and XD overlays write nothing for them. In those groups every other present type holds a marker at `damageTaken.shadow`. Gimmick fields, and `power` where PokeAPI has none, do not apply and stay left out.
5. **Today's known holes** are the entries of `exceptions/absent-fields.json`: forme `baseExperience`, `evYield`, `height` and `weight`, item `name` and `introducedIn`, and a Pokédex `introducedIn`. Index rows copy the marker. An entity whose `introducedIn` is a marker is never `future`. Gigantamax weight, text redactions, sprite gaps and the rebuild spec's own `null`s, such as a location's `region`, stay as they are.
6. **Views and the client.** A view removes no field and carries no `unsourced` list, and neither do the per-group index rows. A field holding a marker matches only `{ not }` in a filter. A view's `heldItems` is a `did-not-exist` marker for coverage `absent` and a `no-source` marker for `not-in-sources`. The stored `Forme.heldItems` list does not change. Record types declare `T | Missing` where the top level can hold a marker, and view types add the places only an overlay can fill. A check that markers sit only in those places replaces the check on `unsourced` names.
7. **Legends move values.** "Effects" means `effect`, `shortEffect`, `critRatio`, `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit` and `ohko`. Other move fields take the base and appear in the side-game inferred-fields table, except Growth's `type` in Z-A, which stays `no-source`. Mega Dimension resolves like Legends: Z-A, so its moves and Meditite and Medicham get the same markers.
8. **Manual fill file.** It is `tables/manual-fill.json`, with entries `{ key, value, source, added }`. The key is `<kind>:<id>:<fieldPath>` for a top-level value, with `:<vg>` added for an overlay value. A value must match the field's type. A fill changes only the value its key names, canonical form is computed after fills, and an entry whose key holds no marker fails the build.
9. **Bump detector.** A field type that gains `Missing` is a retyped field, so it counts as breaking.
10. **From [Settle presence of the ??? type](./021-unknown-type-presence.md).** `lastGeneration` is optional, current-only and set only on `???`, and the build checks it against `@pkmn/data`.
11. **From [Settle where Z-A learnsets come from](./036-za-learnset-source.md).** "Read only for presence" is about the mod's learnsets, so its three mega stat overrides still apply. Nihil Light's exception is a `present` entry in `exceptions/presence-unknown.json`. An excuse that keeps the mod's absence is a `history-conflicts.json` entry with field `presence`. Mega Dimension learnsets get no marker, because a DLC group has no learnset rows to hold one.
12. **From [Settle the gap row check](./037-gap-row-check.md).** The build report names each missing value by kind, ID, field path, group or top level, and code.
