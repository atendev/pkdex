# Changelog

All notable changes to pkdex are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). While pkdex is 0.x, a minor release can be breaking.

## Unreleased

### Breaking (API)

- `Dex.load()` becomes `await createDex()`. `createDex()` returns a client at once and loads files on demand.
- The flat dex namespaces are replaced by `species`, `formes`, `moves`, `items`, `abilities`, `pokedexes`, `locations`, `locationAreas`, `types`, `natures`, `games`, `versionGroups`, `generations`, `learnMethods`, `learnsets`, `encounters`, `sprites`, `evolution` and `machines`.
- `getSprites` and `getAllSprites` are replaced by `sprites.url`, `sprites.first` and `sprites.list`.
- `includeDLC` and the `regional-*` Pokédexes are removed. The 34 PokeAPI-named Pokédexes replace them.

### Breaking (schema)

- The flat Pokémon record becomes a species, its formes and their appearances.
- `flavorText` is removed from species. Read Pokédex entries from PokeAPI through `sourceIds.pokeapi`.
- IDs and file paths change. `renames.json` maps the 0.1.x form, move, ability and evolution chain IDs that went away to their current ones. A cosmetic form maps to its base forme and a typed Hidden Power to `hidden-power`, so the variant is not carried over. The four DLC game IDs (`the-isle-of-armor`, `the-crown-tundra`, `the-teal-mask`, `the-indigo-disk`) split into one game per version and are not mapped.
- `generation` is replaced by `introducedIn`.

### Added

- `mechanics` on each version group says whether its games have abilities, hidden abilities, natures, held items, breeding, evolution and effort yields, whether Special is one stat or two, and whether a move's category follows its type. A state no source shows is `not-in-sources`.
- `presenceCoverage` on each version group says whether the sources list its formes, moves, abilities and items fully (`sourced`), in part (`partial`) or not at all (`not-in-sources`). Entities the sources do not reach will read `unknown`.
- `heldItemCoverage` on each game says whether the dataset holds wild held items for it: `present` in 24 games, `absent` in the six Gen 1 games, `not-in-sources` in 23. It comes from `tables/held-item-coverage.json` with a cited reason per game. Colosseum and XD rows carry a note that PokeAPI does not say whether the Pokémon are wild or snagged. Six build checks keep the table, the mechanics table and the held item rows consistent.
- `introducedIn` of 24 moves (Dire Claw to Take Heart, `@pkmn` numbers 827 to 850) is 8, not `@pkmn`'s number-derived 9, from `tables/move-introduced-in.json` with PokeAPI's generation as the source. They are present in Legends: Arceus.
- `docs/` with a schema reference generated from the record types, a limitations page and release notes for maintainers.
- Links in the README of the npm package point at the release tag.
