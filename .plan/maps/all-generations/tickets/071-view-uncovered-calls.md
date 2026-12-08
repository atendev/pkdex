---
type: grilling
blocked_by: [018-game-view-and-strict-options]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Settle how a view answers Pokédex, location and catalog calls

## Question

A game view passes Pokédex, location, `locationAreas` list and `bySource`, catalog, `learnMethods`, `formes.species` and meta calls through unchanged, because no ticket stated an as-of rule for them. Decide what each should answer on a view. Found by [Build the game view and strict options](./018-game-view-and-strict-options.md).

## Answer

A view gives a call an as-of rule only where the shipped data states one per version group. Pokédexes get one, because every version group already lists its Pokédexes (`pokedexes`, from PokeAPI) and a cited `pokedexCoverage`. Locations, location areas and the catalogs stay dataset-wide, and spec section 11 and the View docs name them. This amends the spec's "answers every call as of the group".

**Pokédexes on a view**

- A dex belongs to the group exactly when the group's `pokedexes` lists it (the same relation as the dex's `versionGroups`). A DLC group reads only its own list, so `the-isle-of-armor` has `isle-of-armor` and not `galar`. Base `sword-shield` already lists both DLC dexes. The View docs say so.
- `get` follows the entity rule. A dex in the group returns its record plus `presence: 'present'`. Any other known dex returns `{ id, name, presence }`: `future` when its `introducedIn` is a number above the group's generation, else `absent`. A `no-source` marker never reads as `future`. `undefined` still means an unknown ID.
- National is listed by no group and its `introducedIn` is a `no-source` marker. It is `unknown` in every group, except `absent` in `no-dex` groups (Colosseum, XD). On a view its entries keep every species that is not `future` there (species `introducedIn` at or below the group's generation). Absent species stay, because a national number is the species' `num`, not a roster.
- In a `not-in-sources` group (none today), the listed dexes are `present`, and every other known dex and national are `unknown`. A unit test covers it.
- A regional dex's fields and entries ship as the dex states. `versionGroups` stays the dex's full relation and is not trimmed. The build fails if a group's own dex, DLC groups included and national excluded, lists a species that is `future` in that group (zero rows on the cached full build). The build report lists, without failing, entries whose species is `absent` in the group. On the cached build that is 23 `champions` entries and no others.
- `list` holds present and unknown dexes with `presence` on each row and takes `presence` as a filter field. `bySource` keeps present or unknown IDs.
- `forSpecies` is derived from what `get` shows: rows of present or unknown dexes whose view entries name the species, national first. It has no special case by species presence. A future species gets `[]`, and an absent species keeps its national row and any regional dex that lists it. In a `no-dex` group it is `[]`. An unknown species ID gives `undefined`.

**Dataset-wide on a view**

- `locations.get`, `list` and `bySource`, and `locationAreas.list` and `bySource`, stay dataset-wide. `locationAreas.get` keeps only the view's games' encounters, as today. No shipped field says which groups a location exists in. Filtering by encounters would hide towns and partly covered games. Filtering by region fails for HeartGold/SoulSilver and the Scarlet/Violet DLC. PokeAPI `game_indices` give only a generation. A gap row is added.
- `games`, `versionGroups`, `generations`, `learnMethods`, `formes.species` and `meta` stay dataset-wide. They describe the dataset and are needed to read view output, such as an encounter's `version` or a group ID for `dex.at`. `versionGroup.games` already names the view's games. No record says which learn methods a group has, and `formes.species` is a fixed ID mapping.

**Gap rows:** "Which games have a National Pokédex" and "Which locations exist in each version group" are added to [gaps.md](../assets/gaps.md).

**Excluded:** a DLC group reading its base group's dexes; trimming regional entries by presence; dropping absent species from national; `[]` from `forSpecies` for absent species; filtering locations by encounters, region or `game_indices`; filtering `games` or `learnMethods`.

**Follow-up:** one task ticket builds the view Pokédex namespace (typed like the other view lookups, plus `forSpecies`), the future-entry build check, the absent-entry report line, unit tests for the DLC, `no-dex` and `not-in-sources` cases, and the spec section 11 and View docs changes. A research ticket checks the 23 Champions dex species that the Champions roster has as absent, on fresh data. It does not block the build.

Decided in auto mode by the main thread and a grilling subagent over two rounds. Report: [071-view-uncovered-calls.md-report.md](../assets/071-view-uncovered-calls.md-report.md).
