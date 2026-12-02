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

## Not yet specified

- Learnsets for games PokeAPI does not cover well, and whether event data gains history. Sharpens after the side game sources are known.
- Whether per-game indexes are needed for move learners, type matchups or presence lists. Depends on storage and the client API.
- The implementation tickets. [Assemble the generations spec](./tickets/013-assemble-the-spec.md) creates them.

## Out of scope

- Collecting by hand, or from a new source such as Bulbapedia, anything PokeAPI and `@pkmn` do not supply. It is recorded as a gap.
- Publishing the release.
- Games outside pkdex's games list, such as Pokémon GO, Stadium and Mystery Dungeon.
- Smogon tiers, format legality, damage calculation, Pokédex entry text and languages other than English.
