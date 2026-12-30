# Ship Paldea, Hisui and Z-A spawns and the Pokéwalker: decision report

Auto mode. Every choice below was made by the agent while building and audited by the council. None reopens ticket 011 or 012.

## Decisions

| Question | Choice |
| --- | --- |
| Which bare Serebii rows a detailed row replaces | The one with the same game, place, kind and forme. Any other Serebii row stays. |
| Looks, such as a Burmy cloak | `appearance` ships from the page's form suffix and PKHeX's form number, unless it is the default look. |
| A spawn Serebii lists without a look and PKHeX lists with one | One row, with the look, unless PKHeX also has the default look there. |
| Records with a Tera type in PKHeX's fixed spawn file | They are wild Tera battles, so `kind` is `tera`. 21 forme, place and level sets have both kinds in both paired games, as in PKHeX's file. |
| PKHeX spawns in towns no page lists | They ship. |
| `undergroundLevels()` on a view of another game | An empty list. |
| How the build finds that PokeAPI added one of the seven places | It compares names and IDs, with and without `paldea`. |
| Visible and rare spawns of a Grand Underground cave | Separate rows, so a forme can have two for one cave. |
| Alpha level `32-25` (Combee, four Hisui pages) | Left out as a misprint. |
| A weight cell of `?` | No weight and no time for that cell. |
| A level cell with several ranges | One row for each range. |
| Great Crater of Paldea | Its page's table of fixed encounters ships. |

## Coverage

| Game | Pages with rows |
| --- | --- |
| Scarlet, Violet and their DLC | 51 of 51 |
| Legends: Arceus | 82 of 83 (Galaxy Hall has gifts only) |
| Legends: Z-A | 20 of 20 wild zone pages. 43 pages have zone rows in all; the other 23 are listed as gaps |

11,780 place rows for 661 formes, and zone rows for the Grand Underground (1,572), Z-A (255) and the Pokéwalker (324). PKHeX confirms 1,192 of Serebii's 1,238 fixed spawns and Tera battles at the same place and level. The place index is 2.3 MB, its largest file 30 KB.

## Listed gaps

The full list is under "Wild place rows" in `docs/limitations.md`. The ones that are choices:

- Colonnade Hollow (16 rows), Crevasse Passage (2) and Secret Hollow (1): PokeAPI has no location, and ticket 012 allows seven own locations. A new ticket is proposed.
- Mega Dimension hyperspace lists, other Z-A pages that are not wild zones, gift and mission-only rows, Paldea special rows, herd groups and Research Station story battles.
- Biome, gender and "only near the border" on place rows: ticket 012's shape has no field for them.
- The chance and step count of a Pokéwalker slot.

## Audit

Approved in round 2 by two seats: Claude (`claude-opus-5-6`) 9 of 10 and Gemini (`gemini-4-neon`) 9 of 10. The GPT seat was skipped because 17 Copilot credits were left.

| Round 1 blocking problem | Fix |
| --- | --- |
| Three spawns shipped twice, with and without a look | One row, with the look |
| PKHeX's Tera battles shipped as `fixed`, most of them beside Serebii's `tera` row | Tera type is read, `kind` is `tera`, equal rows ship once |
| No schema page for `UndergroundLevel` | Page added |
| A forme ID was looked up as a species ID | A forme to number map |

Minor problems declined:

- Version exclusives by form in PKHeX's fixed spawn file: the file holds no Blaze or Aqua Breed Tauros.
- An empty `all=` on a Hisui row: every one on the cached pages checked is ticked.
- 0 as the marker for "after the Elite Four": the pages have no 0-badge row.

## What was not verified

- No row was checked in a game.
- An offline build still rewrites the five golden records of ticket 038. Those rewrites were not kept.
- `manifests/` were not rebuilt from fresh sources.
