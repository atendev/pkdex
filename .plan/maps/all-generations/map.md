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
- [Decide how evolutions work per game](./tickets/008-evolution-history.md) — a per-game lookup is derived from the chain file: edge status comes from a new `evolution` mechanic, then forme presence, then mod pruning, and each method carries only `recorded` (tagged for that group). `versionGroups` becomes `recordedIn` and `current` becomes `isDefault`, which names no game and supersedes the rebuild's snapshot wording. `exceptions/evolution-source-errors.json` drops the Feebas/BDSP Meteorite row. The per-game method list is a gap for every group.
- [Decide how wild held items ship](./tickets/009-wild-held-items.md) — held items stay per game on `Forme.heldItems`, because Diamond and Pearl differ. Each game gets `heldItemCoverage` (`present | absent | not-in-sources`) from a cited table, `tables/held-item-coverage.json`, with 24 present, 6 absent and 23 not-in-sources. Colosseum and XD rows ship with a note that cites only PokeAPI, and six build checks are added.
- [Map history fields to the mechanics that govern them](./tickets/017-field-mechanic-mapping.md) — each history field names its governors in an `@mechanic` tag. New `breeding` key (Gen 1 `absent`, cited by egg learn data) and `effortYield` key (Gens 1-2 `not-in-sources`). Type, Fling and Natural Gift presence govern their fields, so the snapshot `naturalGift` becomes `null`. A new `???` type record (ID `unknown`) covers Curse in Gens 2-4. Gimmicks get no key. The type chart per group is settled, with Shadow left to [Decide how shadow moves and the Shadow type ship](./tickets/016-shadow-moves-and-type.md).
- [Choose the storage layout for history](./tickets/010-storage-and-schema-version.md) — history embeds per record as `history: { [vg]: overlay }`, group-major differences from the snapshot with reserved `unsourced` and `unset` keys and written-out mechanic nulls. The snapshot writes `null` only where a governor is absent in scarlet-violet. Presence lives in `presence/{vg}.json` rosters. `mechanics`, `presenceCoverage` and `granularity` go on version groups, `heldItemCoverage` stays on games and edges get `absentIn`. No index is added, and `schemaVersion` goes to 2 once, in the build.
- [Decide the shape of Shadow moves and the Shadow type](./tickets/016-shadow-moves-and-type.md) — Shadow moves and the Shadow type keep their PokeAPI values at the top level. `Move` and `PokemonType` become unions narrowed on `shadow`. PP, flags, structured effects and Shadow effectiveness are unsourced, and every type in Colosseum and XD names `damageTaken.shadow` unsourced (this replaces part of the `???` rule in [Map history fields to the mechanics that govern them](./tickets/017-field-mechanic-mapping.md)). The type is present only where Shadow moves are. Targets map through a cited table.

## Not yet specified

- Whether side game learnsets need anything beyond what PokeAPI already gives.
- Whether per-game indexes are needed for move learners, type matchups or presence lists. Storage adds none. Depends on the client API.
- The implementation tickets. [Assemble the generations spec](./tickets/013-assemble-the-spec.md) creates them.

## Out of scope

- Collecting by hand, or from a new source such as Bulbapedia, anything PokeAPI and `@pkmn` do not supply. It is recorded as a gap. The one exception is upstream Showdown for `gen9legends`, per [Decide source authority for historical values](./tickets/004-source-authority-and-conflicts.md).
- Earlier patch states of a game, such as Showdown's `gen9predlc` and `gen9dlc1`. pkdex shows each game's final patch.
- Publishing the release.
- Games outside pkdex's games list, such as Pokémon GO, Stadium and Mystery Dungeon.
- Smogon tiers, format legality, damage calculation, Pokédex entry text and languages other than English.
