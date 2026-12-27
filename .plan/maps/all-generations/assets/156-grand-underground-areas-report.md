# Decision report: Grand Underground biome caves

Ticket: [Decide pkdex-owned areas for the 18 Grand Underground biome caves](../tickets/156-grand-underground-areas.md). A grilling ticket run in auto mode: the main thread wrote the questions and recommendations, a grilling subagent (sonnet) answered them over two rounds. Nothing is built here.

## Evidence

[156-underground-probe.py](./156-underground-probe.py) compares the 18 pages in `tests/fixtures/pipeline/bulbapedia.json.gz` with PKHeX's `encounter_bd_underground.pkl` and `encounter_sp_underground.pkl` at the pinned commit `cd20cbe` (sha256 `39576591...` and `f23a620e...`, fetched once each from GitHub, kept outside the repo).

| Fact | Brilliant Diamond | Shining Pearl |
|---|---|---|
| (cave, species) cells | 738 | 744 |
| Cells under Visible Encounters / Rare Spawns / both / rare only | 716 / 66 / 44 / 22 | 725 / 65 / 46 / 19 |
| Species on the pages / in PKHeX's underground file | 182 / 182, the same set | 183 / 183, the same set |
| Species in no overworld file (not from the probe: a one-off comparison with the build's cached `pkhexwild` extract of `encounter_bd` and `encounter_sp`) | 35 | 38 |
| Species whose lowest level differs between page and file | 42 | 44 |

- The pages hold 898 rows (806 visible, 92 rare), all with the method cell `Cave` and none with a form. Together they name 203 species.
- 798 visible rows rate "Varies". The rare rows have a percent that sums to 100 per game and cave (99.9 where 14.3% is used), so it is a share of rare spawns and not an encounter rate. Eight visible rows of Grassland Cave read 5%, and the extract does not say why.
- The page's levels are 16-63, 25-63, 42-63 or 50-63.
- PKHeX's 75 tables per game are not tied to a cave by any source pkdex accepts (ADR 0005, Hematite's sheet).
- Only Shellos and Gastrodon have a form above 0 in the files.

## Decisions

"Accepted" means the grilling subagent took the main thread's recommendation.

| # | Question | Options | Choice and reason | Who |
|---|---|---|---|---|
| 1 | Does pkdex make its own location or areas? | 18 areas under a pkdex location; none; ship nothing | None. An area exists to hold an encounter table (`CONTEXT.md`), and no cave has a rate, so the areas would be empty or `Encounter.rate` would turn optional for everyone. A pkdex ID could also clash with a later PokeAPI one | main thread, accepted |
| 2 | Where do the lists go? | `WildZone`; `WildPlace`; a new record | `WildZone`, new kind `grand-underground`, zone the cave slug. It is the shape the user chose in ticket 108 for species-per-zone lists with no rate. `WildPlace` needs a PokeAPI location. This adds a third kind to the two ticket 108 defined and leaves its two kinds and their rows as they are | main thread, accepted |
| 3 | Rates | none; an optional field for the percents; a marker per row | None. The rare percents are not encounter rates. The gap is recorded in `gaps.md`, the limitations and the coverage notes | main thread, accepted |
| 4 | Rare spawns | merge with visible; a flag; leave out | Merge. Both mean the forme is met in the cave. The limitations say the split is lost | main thread, accepted |
| 5 | Levels | none; the page's; PKHeX's | None. `WildZone` has no level, and the two sources differ on the lowest level of 42 and 44 species | main thread, accepted |
| 6 | Cross-check | read PKHeX's underground files for species only; rely on this comparison; use the overworld files | Read them for species only, which amends ADR 0005. The ADR kept them out because levels and tables have no stated meaning, and neither is read. Ticket 108 checked its two lists against each game's wild file, and no rule there names a file for other games. For this list the underground file is the game's wild file, so the check has the same strength. The overworld files would drop 35 and 38 true species. The check cannot confirm which cave a species is in: that rests on Bulbapedia alone | main thread, accepted with that limit added by the subagent |
| 7 | Shellos and Gastrodon | leave out; ship | Ship. The main thread first said leave out and the subagent agreed. The main thread then found the premise wrong: the seas are appearances of one forme (`CONTEXT.md`, `docs/limitations.md` on place rows), so a row claims nothing about the sea. The subagent withdrew its answer | main thread, corrected in round 2 |
| 8 | One build ticket or several | one; split | One | main thread, accepted |
| 9 | Build checks | two-way species match; one-way | Two-way, compared by national number, plus the 18 pages by name | main thread, accepted, page names added by the subagent |
| 10 | The 898 rows in the `bdsp:left-out` count | keep; remove | Remove, since they now ship as zone rows, with a test | main thread, accepted, test added by the subagent |

The subagent raised two more points that did not hold: that the client needs a change (`src/encounters.ts` already filters zones by game for every game with `wildLevels`), and that Bulbapedia may not be approved (ADR 0005 approves it, and ticket 127 reads these pages).

Not covered: which table PKHeX uses for which cave, statue effects on rates, story or National Pokédex unlock conditions, and land against water spots.

## Audit

Council, two seats (gpt skipped, Copilot credits 17 of the 20 needed). Every decision above is covered by the round 2 approval.

- Round 1: claude DISAPPROVE 6, gemini APPROVE 8. Claude's two blocking points said the new kind and the underground check depart from ticket 108. The extension is now flagged in the ticket, and the check is explained in decision 6 (rebutted: ticket 108 checked each list against its own game's file). The minor points on the probe, the overworld row's origin and the gap row's status are fixed.
- Round 2: APPROVE. claude 8, gemini 9.
- Declined, both minor, from claude: a note that two caves' rare shares sum to 99.9 (the Evidence section already has it), and the probe raising on a rare cell with no percent (it should fail there).

Skipped gates: no user interview and no commit question, as auto mode and the master's brief say. No tests ran, since only `.plan/` changed.
