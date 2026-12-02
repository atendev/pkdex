# All generations

## Destination

pkdex ships how the data stood in every version group, side games included: everything the sources can supply. The map first settles a spec at `spec.md` in this folder, then carries the build as `task` tickets, and ends with a report of everything no source supplies.

## Notes

- Builds on the finished [pkdex rebuild map](../pkdex-rebuild/map.md). Its decisions stand unless a ticket here supersedes one by name.
- Base branch is `wayfinder/pkdex-rebuild-master`, not `main`. This map's master branch, `wayfinder/all-generations-master`, is already cut from it. `main` still holds the old library.
- Release is on hold. Do not merge to `main`, run `release.yml` or publish. With no users, the schema may change freely.
- Charting choices: spec then build, all the sources have, history per version group, side games included. "Game pair" means version group. Side games means those already in pkdex's games list.
- **Gap rule:** any ticket that finds data no source supplies adds a row to [assets/gaps.md](./assets/gaps.md). Hand-filling such data is out of scope.
- Planning tickets produce decisions. The `task` tickets added after the spec carry the build.
- Skills: `grilling` and `domain-modeling` for grilling tickets, `prototype` for prototype tickets, `why` and `blast-radius` when a decision changes the schema, IDs or the client. Terms live in `CONTEXT.md`.
- Research so far: [sources](./assets/research-sources.md) and [blast radius](./assets/research-blast-radius.md). Treat items they mark unverified as open.
- Already per version group or per game in today's data: learnsets, encounters, Pokédexes and locations. Sprite sets already include older eras.
- Open problems from the last map, to fix before any release. They need no decision and may land on their own commits: the encounter coverage table omits 11 games with no data; the changelog says `renames.json` maps old IDs but it is empty; `release.yml` publishes with provenance from a private repo (expected to fail, untested).

## Decisions so far

- [Find sources for side game values](./tickets/001-side-game-sources.md): PokeAPI already covers side game learnsets, dexes and tagged evolutions. `@pkmn/mods` adds Let's Go and Champions values and `@pkmn/sim` adds BDSP and Legends: Arceus. Z-A has a mod only in upstream Showdown, and Colosseum and XD have no species presence source.
- [Find what can be split by version group](./tickets/002-version-group-history-sources.md): PokeAPI splits only move values, effect prose, in-game text and 24 item prices below a generation. Derive from the `@pkmn` generation value, apply PokeAPI as a difference from the generation's reference group, then apply mods.
- [Define the history key and vocabulary](./tickets/003-history-key-and-vocabulary.md): history is keyed by (entity, version group), and each group resolves on its own: the `@pkmn` value for its generation, then the group's source differences, then its mods. Groups have no value order. The snapshot is scarlet-violet's final patch, earlier patch states are not modelled, and ADR 0002 replaces generation overlays with version group overlays.
- [Decide source authority for historical values](./tickets/004-source-authority-and-conflicts.md): `@pkmn` is the base for battle values, PokeAPI applies as a version-group difference, and mods go last. Conflicts fail the build until `exceptions/history-conflicts.json` excuses them. Showdown is allowed only for `gen9legends`, `@pkmn` is pinned to 0.10.15 with mods and sim, and pret and PKHeX are checks only. Its allowance of the SV patch-state mods is withdrawn by [Choose which fields carry history](./tickets/007-history-fields.md).
- [Model what exists in each game](./tickets/005-presence-per-game.md): presence is stored per forme, move, ability and item per version group as present or absent, with an unobtainable mark. `future` comes from `introducedIn` and the group's generation, so "cut" and "never added" are both `absent`. `unknown` comes from coverage per kind and group, or from `exceptions/presence-unknown.json`. `availability` stays, with an exact check against scarlet-violet. Old-only entities keep the existing ID rule.
- [Represent mechanics that did not exist yet](./tickets/006-missing-mechanics.md): each version group gets a cited mechanics record (abilities, hiddenAbilities, natures, heldItems, specialStat, moveCategory). In an overlay, `null` means no such thing and the `unsourced` list means no source. Gen 1 Special keeps six stats with spa = spd, and category before Gen 4 is `@pkmn`'s type-derived value.
- [Choose which fields carry history](./tickets/007-history-fields.md): every field is classed by whether a source can vary it by group. Item `price` and `hiddenAbilityUnreleased` are added, per-era effect text ships from `@pkmn` (about 317k characters) and PokeAPI change prose does not. The SV patch-state mods and `gen8dlc1` are dropped as value sources, and event data gets no history.

## Not yet specified

- Whether side game learnsets need anything beyond what PokeAPI already gives.
- Whether per-game indexes are needed for move learners, type matchups or presence lists. Depends on storage and the client API.
- The implementation tickets. [Assemble the generations spec](./tickets/013-assemble-the-spec.md) creates them.

## Out of scope

- Collecting by hand, or from a new source such as Bulbapedia, anything PokeAPI and `@pkmn` do not supply. It is recorded as a gap. The one exception is upstream Showdown for `gen9legends`, per [Decide source authority for historical values](./tickets/004-source-authority-and-conflicts.md).
- Earlier patch states of a game, such as Showdown's `gen9predlc` and `gen9dlc1`. pkdex shows each game's final patch.
- Publishing the release.
- Games outside pkdex's games list, such as Pokémon GO, Stadium and Mystery Dungeon.
- Smogon tiers, format legality, damage calculation, Pokédex entry text and languages other than English.
