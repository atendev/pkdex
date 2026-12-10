# Changelog

All notable changes to pkdex are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). While pkdex is 0.x, a minor release can be breaking.

## Unreleased

### Breaking (API)

- `Dex.load()` becomes `await createDex()`. `createDex()` returns a client at once and loads files on demand.
- The flat dex namespaces are replaced by `species`, `formes`, `moves`, `items`, `abilities`, `pokedexes`, `locations`, `locationAreas`, `types`, `natures`, `games`, `versionGroups`, `generations`, `learnMethods`, `learnsets`, `encounters`, `sprites` and `evolution`.
- A question about another game goes to a view, `await dex.at(group)` or `await dex.at({ game })`, which answers as of that group or game. Locations, location area lists, `games`, `versionGroups`, `generations`, `learnMethods`, `formes.species` and `meta` stay dataset-wide. `learnsets.get` and `moves.learners` take no `versionGroup` option, `encounters.forForme` and `forSpecies` take no `game` option, and `machines.get(moveId)` takes no group and exists only on a view.
- Every call checks its option keys. An unknown key is `bad-argument` with a hint naming `dex.at`.
- In a view, `get` of an entity the group lacks (`absent`) or that came later (`future`) returns a stub, `{ id, name, presence }`. Other records carry `presence` and `unobtainable` and no `history`. Lists hold present and unknown entities and have no `availability` filter. Evolution edges carry `status` and methods carry `recorded` in place of `absentIn` and `recordedIn`.
- Values may be missing markers, `{ missing, note }`, on `dex` and on views. Test them with the exported `isMissing()`.
- `getSprites` and `getAllSprites` are replaced by `sprites.url`, `sprites.first` and `sprites.list`.
- `includeDLC` and the `regional-*` Pokédexes are removed. The 34 PokeAPI-named Pokédexes replace them.
- `EncounterCoverage` gains two values, `species-and-levels` and `species-and-levels-shared`, so a `switch` over `encounterCoverage.status` or `EncounterBlock.coverage` that has no default no longer covers every case. `EncounterBlock` gains an optional `wildLevels`.

### Breaking (schema)

- The flat Pokémon record becomes a species, its formes and their appearances.
- `flavorText` is removed from species. Read Pokédex entries from PokeAPI through `sourceIds.pokeapi`.
- IDs and file paths change. `renames.json` maps the 0.1.x form, move, ability and evolution chain IDs that went away to their current ones. A cosmetic form maps to its base forme and a typed Hidden Power to `hidden-power`, so the variant is not carried over. The four DLC game IDs (`the-isle-of-armor`, `the-crown-tundra`, `the-teal-mask`, `the-indigo-disk`) split into one game per version and are not mapped.
- `generation` is replaced by `introducedIn`.
- `schemaVersion` in `meta.json` moves from 1 to 2. The client reads only 2 and rejects a data tree with another value (`schema-mismatch`). A client that reads 1 rejects this data. There is no history flag in `meta.json`.
- Forme, species, move, ability, item and type files may hold `history`, a map from version group ID to the fields that differ there. A field a group has no value for holds a missing-value marker (`{ missing: <code>, note }`) instead of being left out, at the places the record types list.
- `presence/{versionGroup}.json` lists the formes, moves, abilities and items present in each version group. `types.json` records gain `lastGeneration` on the `???` type.

### Added

- Wild level indexes for Legends: Arceus, Brilliant Diamond, Shining Pearl, Scarlet, Violet, Legends: Z-A and Mega Dimension, which have no encounter rows. `indexes/forme-wild-levels/{formeId}.json` holds, per game, the lowest and highest level of each forme in the game's wild file (numbers read from kwsch/PKHeX), and an encounter block of `encounters.forForme` and `forSpecies` carries them as `wildLevels` when its coverage is `species-and-levels` or `species-and-levels-shared`. They have no method, place or rate, and a forme with no row is not thereby absent from the game. Scarlet and Violet read one file shared with both DLCs, so their rows do not say which version has the forme, and the four DLC games stay `none`.
- `formes/index.json` and `moves/index.json` rows carry `introducedIn`, and `formes.list` and `moves.list` filter on it, on the dex and on a view.
- `mechanics` on each version group says whether its games have abilities, hidden abilities, natures, held items, breeding, evolution and effort yields, whether Special is one stat or two, and whether a move's category follows its type. A state no source shows is `not-in-sources`.
- A DLC group names the group it expands in `expansionOf`. `learnsets.get` and `moves.learners` for a DLC group, which returned nothing, now return the learnsets of that group and name it in `versionGroup`.
- `presenceCoverage` on each version group says whether the sources list its formes, moves, abilities and items fully (`sourced`), in part (`partial`) or not at all (`not-in-sources`). Entities the sources do not reach will read `unknown`.
- Item presence in `x-y` and `sun-moon` follows `@pkmn`'s mods for those games. In `x-y`, 17 Mega Stones and the Red and Blue Orb are absent, and the Custap, Jaboca, Micle and Rowap Berries, Latiasite and Latiosite are marked `unobtainable`. In `sun-moon`, the Kommonium, Lunalium, Lycanium, Mimikium, Solganium and Ultranecrozium Z are absent.
- `heldItemCoverage` on each game says whether the dataset holds wild held items for it: `present` in 24 games, `absent` in the six Gen 1 games, `not-in-sources` in 23. It comes from `tables/held-item-coverage.json` with a cited reason per game. Colosseum and XD rows carry a note that PokeAPI does not say whether the Pokémon are wild or snagged. Six build checks keep the table, the mechanics table and the held item rows consistent.
- `introducedIn` of 24 moves (Dire Claw to Take Heart, `@pkmn` numbers 827 to 850) is 8, not `@pkmn`'s number-derived 9, from `tables/move-introduced-in.json` with PokeAPI's generation as the source. They are present in Legends: Arceus.
- Abilities ship `history` for `effect`, `shortEffect` and `flags`. Items ship it for `effect`, `shortEffect`, `fling`, `naturalGift` and the new `price` (PokeAPI, in Pokédollars). The snapshot `naturalGift` of every item is a `did-not-exist` marker; read the value from a group that has Natural Gift.
- Ability `num` is PokeAPI's ID where PokeAPI has the ability, which changes 20 values.
- A view's `pokedexes` answers for its version group: `get` returns the record plus `presence`, or a stub, `list` and `bySource` keep present and unknown dexes, and `forSpecies` returns the species' numbers in them. The build fails when a group's own Pokédex lists a species from a later generation.
- `items.heldBy(itemId)` lists the formes that hold an item in the wild, on `dex` for every game and on a view for its games.
- `docs/` with a schema reference generated from the record types, a limitations page and release notes for maintainers.
- Links in the README of the npm package point at the release tag.
