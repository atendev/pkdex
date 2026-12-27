# Random-battle sets (ticket 020)

Measured 2026-12-27 on `smogon/pokemon-showdown` commit `3d04c821e98f0eb57591433cd517e0a25963319e` (MIT), folder `data/random-battles/`.

## Method

- Sizes: each JSON file rewritten as compact JSON, names and IDs turned into pkdex-style slugs, tarred one file per source file, gzip -9. This approximates a release, not the build output.
- Names were matched against Showdown's own dex files, not a pkdex build. In the files proposed to ship, one key needs a crosswalk entry: `taurospaldea` in `champions/rrr-sets.json`. The unmatched move names are in the invented modes.
- Change rate: `git log` of the JSON files since 2025-12-27.

## What is data and what is code

The JSON files are data. `teams.ts` beside them is code that draws a team from that data.

| In JSON (ships) | Only in code (does not ship) |
| --- | --- |
| Per forme: level, roles, move pool per role, abilities, Tera or preferred types | Which 4 moves are drawn from a pool |
| Gen 1: move pool, exclusive, essential and combo moves | Items in standard random battles, EVs, IVs, nature |
| Let's Go, BDSP: move pool only | Cosmetic and battle-only forme choice, team balance rules |
| Factory and Gen 8 CAP 1v1: whole sets (item, ability, nature, EVs, IVs, moves; where used also Tera type, weights, usage, flags, gender, nickname, shiny, happiness, Gigantamax) | Which sets make one team, and almost every factory level |
| Draft Factory matchups: two whole teams per entry, as Showdown's packed strings | Which matchup and side are drawn |
| Champions Roster Ranch Rumble: flagship move, secondary move (2 formes) and other moves | |

Levels are not always in the data. Gen 2 writes 35 of 141 and code takes the rest from a tier table. Let's Go (577), BDSP (296), Gen 8 CAP 1v1 and Rumble have none. All other per-forme random-battle files have one on every forme.

The factory files have no level per forme. Gen 6, 8 and 9 Factory and Gen 8 and 9 BSS Factory write none at all. Gen 7 Factory, Gen 7 BSS Factory and Gen 9 1v1 Factory write it on one set each. Code supplies the rest.

`abilities`, `role` and `movepool` are candidates the generator picks from, so a standard record is not a playable set. A factory set or a matchup team is.

## Coverage

| Group | Files | Games or mode (formes) | Raw KiB | gzip KiB |
| --- | --- | --- | --- | --- |
| Standard random battle | 14 | Gen 1 (146), 2 (141), 3 (220), 4 (295), 5 (388), 6 (482), 7 (574), Let's Go (577), 8 (449), BDSP (296), 9 singles (509) and doubles (501), Champions singles (373) and doubles (369) | 1,168 | 156 |
| Factory (formes, tiers, sets) | 8 | Gen 6 (346, 6, 1,002), Gen 7 (434, 8, 1,686), Gen 8 (290, 7, 593), Gen 9 (223, 6, 630); BSS Gen 7 (114, 410 sets), 8 (114, 250), 9 (114, 364); Gen 9 1v1 (99, 174) | 1,171 | 136 |
| Little Cup, Free-For-All, Roster Ranch Rumble | 3 | Gen 9 baby (245), FFA (498), Champions (263) | 325 | (with standard: 199) |
| CAP | 2 | Gen 9 CAP (41), Gen 8 CAP 1v1 (31) | 23 | 4 |
| Invented modes | 4 | Halloween (127), Touhoumons (130), Mix and Mega Limited Supply (96), ChatBats (98) | 112 | 19 |
| Draft Factory matchups | 1 | Gen 9: 663 pairs of teams, about 7,900 sets | 897 | 189 |

Super Staff Bros also has hand-written sets, inside code at `data/mods/gen9ssb/random-teams.ts`, outside this folder.

No sets exist for Legends: Arceus or Legends: Z-A. Partners in Crime, Random Roulette and Shared Power have code and no data.

Everything proposed to ship (first four rows and the matchups): 28 files, about 3,580 KiB raw and **530 KiB** gzip. One file per forme instead of one per source file takes the 14 standard files from 156 to 280 KiB.

## Change rate

The JSON files changed on 48 days in 32 weeks of the last year. Gen 9 singles alone changed on 16 days.

## Recommendation

**Ship** the standard, factory, Little Cup, Free-For-All and Rumble sets, the Draft Factory matchups, and the CAP sets in the CAP folder.

- Put them beside the tiers: dated files under `data/competitive/`, read weekly from the same Showdown commit, with `asOf`. They are Showdown's choices, not game facts (ADR 0009).
- Ship `level` only where the file writes it. Do not run or copy the level code.

**Leave out**

- Halloween and Touhoumons: invented game modes, as ticket 010 ruled for their tiers.
- Limited Supply, ChatBats and Super Staff Bros: also invented modes. Each has its own Showdown mod that changes game data, so the sets belong to no real game.
- `teams.ts`: code.

Gaps for `docs/limitations.md`: standard items, EVs, IVs and natures, some random-battle levels and nearly all factory levels are decided by Showdown's code; no sets for Legends games.
