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
| Factory: whole sets (item, ability, nature, EVs, IVs, moves, Tera type, weights) | Which sets make one team |
| Champions Roster Ranch Rumble: flagship move and other moves | |

Levels are not always in the data. Gen 2 writes 35 of 141 and code takes the rest from a tier table. Let's Go (577), BDSP (296), Gen 8 CAP 1v1 and Rumble have none. All other random-battle files have one on every forme.

`abilities`, `role` and `movepool` are candidates the generator picks from, so a record is not a playable set.

## Coverage

| Group | Files | Games or mode (formes) | Raw KiB | gzip KiB |
| --- | --- | --- | --- | --- |
| Standard random battle | 14 | Gen 1 (146), 2 (141), 3 (220), 4 (295), 5 (388), 6 (482), 7 (574), Let's Go (577), 8 (449), BDSP (296), 9 singles (509) and doubles (501), Champions singles (373) and doubles (369) | 1,168 | 156 |
| Factory | 8 | Gen 6 and 7 Battle Factory, Gen 7 and 8 BSS Factory, Gen 8 and 9 Factory, Gen 9 BSS and 1v1 Factory | 1,171 | 136 |
| Little Cup, Free-For-All, Roster Ranch Rumble | 3 | Gen 9 baby (245), FFA (498), Champions (263) | 325 | (with standard: 199) |
| CAP | 2 | Gen 9 CAP (41), Gen 8 CAP 1v1 (31) | 23 | 4 |
| Invented modes | 4 | Halloween (127), Touhoumons (130), Mix and Mega Limited Supply (96), ChatBats (98) | 112 | 19 |
| Draft Factory matchups | 1 | 663 pairs of whole preset teams | 897 | 189 |

No sets exist for Legends: Arceus or Legends: Z-A. Partners in Crime, Random Roulette and Shared Power have code and no data.

Everything proposed to ship (first four rows): 27 files, about 2,690 KiB raw and **340 KiB** gzip. One file per forme instead of one per source file takes the 14 standard files from 156 to 280 KiB.

## Change rate

The JSON files changed on 48 days in 32 weeks of the last year. Gen 9 singles alone changed on 16 days.

## Recommendation

**Ship** the standard, factory, Little Cup, Free-For-All and Rumble sets, and the CAP sets in the CAP folder.

- Put them beside the tiers: dated files under `data/competitive/`, read weekly from the same Showdown commit, with `asOf`. They are Showdown's choices, not game facts (ADR 0009).
- Ship `level` only where the file writes it. Do not run or copy the level code.

**Leave out**

- Halloween, Touhoumons, Limited Supply and ChatBats: invented game modes, the reason ticket 010 used for their tiers.
- Draft Factory matchups: preset team pairs for one mode, taken from draft leagues, not sets of a Pokémon. This is the weakest call of the three: the file is plain, and leaving it out saves 189 KiB.
- `teams.ts`: code.

Gaps for `docs/limitations.md`: items, EVs, IVs, natures and some levels are decided by Showdown's code; no sets for Legends games.
