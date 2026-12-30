# Schema guide

The field tables in this folder are generated from the record types in [`src/records.ts`](../../src/records.ts). This page covers what types cannot say. Paths and file shapes are part of the public 0.x contract, so a rename is a schema change (see [Maintaining](../maintaining.md) and the [changelog](../../CHANGELOG.md)).

## Record pages

[Species](./species.md) · [Forme](./forme.md) · [Move](./move.md) · [Ability](./ability.md) · [Type](./type.md) · [Nature](./nature.md) · [Status condition](./status-condition.md) · [Effort level rules](./effort-level-rules.md) · [Item](./item.md) · [Pokédex](./pokedex.md) · [Location](./location.md) · [Location area](./location-area.md) · [Wild level](./wild-level.md) · [Wild zone](./wild-zone.md) · [Wild place](./wild-place.md) · [Drop](./drop.md) · [Drop tier](./drop-tier.md) · [Underground level](./underground-level.md) · [Game](./game.md) · [Version group](./version-group.md) · [Evolution chain](./evolution-chain.md) · [Learnset](./learnset.md) · [Special entry](./special.md) · [CAP](./cap.md) · [Meta](./meta.md)

History: [Overlays and missing values](./overlay.md) · [Presence](./presence.md)

## Tree layout

Keyed entity types get one file per entity plus an `index.json` that lists every ID with its summary and filter fields. Small closed sets are single files. No whole-dataset bundle ships.

```
data/
  meta.json  manifest.json  NOTICE  LICENSE-DATA
  renames.json                         {type: {oldId: currentId}}, type = directory or file name, such as location-areas
  aliases.json                         {type: {oldName: id}}, older spellings of moves, abilities and items that name one record
  types.json  natures.json  games.json  version-groups.json  generations.json  learn-methods.json  status-conditions.json  effort-levels.json  stat-rules.json  battle-rules.json
  machines.json                        {versionGroup: {moveId: machineItemId}}
  species/index.json  species/{speciesId}.json
  learnsets/{formeId}.json
  moves/  items/  abilities/  pokedexes/           index.json + {id}.json
  evolution-chains/index.json  evolution-chains/{rootSpeciesId}.json
  locations/index.json  locations/{locationId}.json
  location-areas/index.json  location-areas/{areaId}.json
  sprites/{speciesId}.json
  indexes/forme-species.json           formeId -> speciesId
  indexes/species-chain.json           speciesId -> root species
  indexes/species-pokedexes.json       speciesId -> [[pokedexId, number]]
  indexes/move-learners/{moveId}.json
  indexes/forme-encounters/{formeId}.json
  indexes/forme-wild-levels/{formeId}.json
  indexes/forme-wild-zones/{formeId}.json
  indexes/forme-wild-places/{formeId}.json
  indexes/forme-drops/{formeId}.json
  drop-tiers.json
  underground-levels.json
```

- `species/{speciesId}.json` holds `{species, formes}`: the species, all its formes, and each forme's appearances and `events`. `indexes/forme-species.json` resolves a forme ID to its species file.
- `locations/{locationId}.json` holds the location and its area IDs. Each encounter is stored once, in `location-areas/{areaId}.json`. `indexes/forme-encounters/{formeId}.json` is a generated copy of one forme's encounter rows, so it is never edited by hand. `indexes/forme-wild-levels/{formeId}.json` holds [wild level rows](./wild-level.md) for the games whose `encounterCoverage` is `species-and-levels` or `species-and-levels-shared`: the lowest and highest level of the forme in the game's wild file, with no method, place or rate. It is not an encounter list, and a forme with no row is not thereby absent from the game. `indexes/forme-wild-zones/{formeId}.json` holds [wild zone rows](./wild-zone.md) for Legends: Arceus (mass outbreak areas) and Legends: Z-A (wild zones): which zone a forme lives in or comes in, with no method, level or rate. `indexes/forme-wild-places/{formeId}.json` holds [wild place rows](./wild-place.md) for Scarlet, Violet, The Teal Mask and The Indigo Disk (`encounterCoverage.wildPlaces`): the PokeAPI location where a forme is a wild species, a fixed spawn or a wild Tera battle, with no area, method or rate, and a level only for a fixed spawn or a Tera battle. They are not encounters, and a forme with no row is not thereby absent from a place.
- No image files ship. `sprites/{speciesId}.json` holds sprite file stems, and the client builds URLs from them.
- `data/NOTICE` and `data/LICENSE-DATA` sit inside the tree so the zip and CDN copies carry them.

## Encoding

Files are minified UTF-8 JSON with full field names and a fixed key order. Arrays are sorted, and no entity file holds a clock value, so identical rebuilds give identical bytes. Nothing is pretty-printed or gzipped on disk.

## IDs

An ID matches `^[a-z0-9]+(-[a-z0-9]+)*$` and is never all digits, so it is safe as a file name everywhere. `toId(name)` derives it. The build fails when an ID equals a reserved stem: `index` inside a type directory, `meta` or `manifest` at the root, or a sibling directory name.

## Absent fields

- An absent optional field is omitted. It is never `null`, `0`, `{}` or a copy of another record. The one exception is the `null` slot in a learnset tuple.
- A required field is absent only through an entry in `exceptions/absent-fields.json`, keyed by entity type, ID and field, with a reason. [Limitations](../limitations.md#absent-values) lists them.
- `availability` on items is present exactly when @pkmn has the item. Absent means "not classified", and clients must not read it as `standard`.

## Learnset tuples

`learnsets/{formeId}.json` is `{"versionGroups": {versionGroup: {method: [entry]}}, "borrowedFrom": {versionGroup: [formeId]}}`. An entry is a bare move ID when level, order and enhancement level are all absent. Otherwise it is the tuple `[moveId, level|null, order|null, enhancementLevel?]`. `level` exists on level-up rows only, so a later position in another row gets `null`. The client rebuilds the [learn record](./learnset.md) from the entry and joins `machine` from `machines.json`.

### Borrowed copies

A forme with no learnset of its own names its source in the forme's `learnsetFrom`. Its learnset file then carries the borrowed groups as copies, and `borrowedFrom` lists the source formes per copied group. Per version group a forme owns or borrows, never both. `borrowedFrom` is omitted when empty.

A DLC group has no entry in any learnset file or move-learners index. Its learnsets are those of the group named by its `expansionOf` in `version-groups.json`, as of that game's final patch, and the client reads them there. This is not a borrow, so `borrowedFrom` says nothing about it.

### The machines join

TM, HM and TR items are ordinary item records. The move a machine teaches lives only in `machines.json`, because one TM number teaches different moves in different version groups. The learn record's `machine` field is joined back from it.

## Precomputed indexes

- `indexes/move-learners/{moveId}.json` is `{"versionGroups": {versionGroup: {method: [formeId]}}, "events": [[formeId, eventIndex]]}`. Borrowing formes are listed under their own ID.
- `indexes/forme-species.json` maps a forme ID to its species ID. `indexes/species-chain.json` maps a species to the root species that names its chain file. `indexes/species-pokedexes.json` maps a species to `[pokedexId, number]` pairs.
- Each `index.json` lists the ID, the name and the species-forme links, plus the filter fields of its type: tags, flags and item fields for the item filters, and the Pokédex fields.

## meta.json and manifest.json

`meta.json` holds `schemaVersion`, `dataVersion`, `generatedAt`, the pinned source versions and per-type counts. Version information lives only there, and entity files have no envelope. See [Meta](./meta.md).

`manifest.json` lists every file except itself with its path, byte size and sha256, so mirrors and consumers can check that the npm, CDN and zip copies match.

## Event references

An event is referenced by forme ID plus its index in the forme's `events` list. @pkmn gives no event IDs and no ordering guarantee, so an event reference holds only within one `dataVersion`. Do not store one across versions.

## `@source` vocabulary

Each record field carries one `@source` tag in its TSDoc. The generated tables show it in the Source column.

| Value | Meaning |
|---|---|
| `pkmn` | Read from [@pkmn/dex](https://github.com/pkmn/ps) (Pokémon Showdown data). |
| `pokeapi` | Read from PokeAPI. |
| `pkmn > pokeapi` | Read from the first, with the second as the fallback when the first lacks the record. A `curated:` table may also be the fallback. |
| `derived` | Computed by the build. The summary states the rule. |
| `curated:<path>` | Read from the checked-in table at `<path>`, relative to the repo root. |

An optional `@crosscheck pkmn` or `@crosscheck pokeapi` marks a report-only cross-check against the other upstream: a mismatch shows in the build report and never fails the build.
