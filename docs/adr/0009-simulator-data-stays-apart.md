# Simulator data stays apart from game facts

Showdown holds four kinds of data: facts about the games, competitive opinion, fan-made Pokémon, and official oddities that are not normal Pokémon. pkdex ships all four and keeps them apart. The owner decided this on 2026-12-27.

- **Game facts** go on the ordinary records, such as a move that breaks Protect.
- **Competitive data** (tiers, formats, ability ratings) goes in `data/competitive/`, in files that carry the date of their source. It never appears on a record.
- **CAP entries** go in `data/cap/`, behind `dex.cap`. This replaces the rule that CAP content never ships.
- **Special entries** (the Pokéstar Studios props and MissingNo.) go in `data/special/`, behind `dex.special`. They come from official games, so they are never called fan-made.

No ordinary record, list, count or index names a CAP or special entry. The build fails if one does.

Competitive data is read from Showdown's repository at each weekly release, because tiers change about monthly and the pinned `@pkmn` packages can be weeks behind. The files are parsed and never run.

## Considered options

- CAP entries in the ordinary folders with a `fanMade` flag. Rejected: anyone who reads the raw files would have to know to filter them out.
- One folder for CAP, Pokéstar and MissingNo. Rejected: it puts official content under a fan-made heading.
- A `tier` field on the forme. Rejected: a monthly opinion would rewrite game records, and filtering by it would need history for nine generations.
- Tiers from the pinned `@pkmn` packages. Rejected: older, and they hold 206 of Showdown's 346 formats.

## Consequences

- A caller who wants tiers beside stats joins two files on the forme ID.
- Format rules change often, so most weeks bring a release.
- No reuse terms for CAP names and designs were found beyond Showdown's MIT licence. If the CAP project objects, `data/cap/` can be removed without touching another record.

## Update 2026-12-27: random-battle data

Random-battle sets, factory sets and draft matchups are competitive data too. They go in `data/competitive/random-battles/`, and the CAP ones in `data/cap/random-battles/`. Decided in [ticket 024](../../.plan/maps/restore-omitted-data/tickets/024-random-battle-shape.md), not built yet.
