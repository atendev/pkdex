# Decision report: trainer records

Ticket: [019](../tickets/019-trainer-records.md). Auto mode was on from the start, so no answer here is the owner's. An `opus` grilling stand-in answered one round of 14 questions on 2026-12-27 and marked none as needing the user.

## Decisions by the grilling stand-in

| Question | Options | Choice |
| --- | --- | --- |
| Record unit | one battle; one person; one row per team | one battle. The sources give no identity for a grunt across games |
| Teams by starter, difficulty, story | inside the battle; separate records | inside, each with `when`, always as a whole team |
| Rematches | separate records; a team with `when`; a flag | a team with `when`, only for the same trainer at the same place |
| Two people in a battle | team list with an index; teams inside each person | inside each person. **Against the agent's recommendation** of an index |
| Multi battles | a battle type; own flag | own `multi` flag: it says who takes part, not the format |
| Member fields | the agent's list | agreed, less `maxMoves`, plus `dvs` and optional `level` |
| pret | fill holes; leave out | fill holes |
| AI flags | leave out; ship | ship where confirmed. **Against the agent's recommendation**: they are plain values, and the owner asked for everything |
| Z-A rows | all but test data; only named ones | all but test data, with `sourceIds`, `pools` and `prizeRate` |
| Class | slug with a lookup; plain text | slug with a lookup, kept inside `trainers/` |
| Facilities | fixed teams ship; pools get a ticket | agreed, plus `picks` |
| Files | per version group; per place; per battle | per version group |
| Unknown conditions | fail and map; ship the text | fail and map; a team with an unmapped condition is left out |
| Unused trainers | leave out; ship marked | ship marked. **Against the agent's recommendation** |
| Prize "none" | leave out; zero | zero. **Against the agent's recommendation**: it is a stated fact |
| Pages that disagree | character page; location page | pret, then the character page for the team and the location page for the place |
| Terms | trainer battle, class, partner | agreed, as "partner trainer", plus rematch and battle facility |

## Decisions by the agent

| Question | Choice | Reason |
| --- | --- | --- |
| Isle of Armor captions | `when.tower` | the captions name the dark or water choice, not a starter |
| `LastHandMega` | gap | joined blocks do not settle its meaning |
| Per-team values | battle type, items, AI flags, Mega flag and Z-A values sit on the team, not on the person or battle (changed after audit round 1) | pret's Roxanne in Emerald changes format and items on rematch |
| Stable IDs | numbers fixed in a checked-in table | identical grunts have nothing else to tell them apart |
| Diamond and Pearl | pret's file is a source | the stand-in asked for the check; `trdata.json` has teams |
| Size | about 620 KiB | 202 for location tables; 411 for team blocks times 4,535 / 7,106, the share left after removing repeats, assuming ticket 018's 6,533 blocks repeat at the same rate; 173 times 3,195 / 3,557 for Z-A |

## Checks run

- Bulbapedia: ticket 018's saved copy of 1,899 pages, counted again by template. 9,388 `Trainerentry` rows by this count, plus 263 with a suffix and 145 `master` rows.
- Team blocks compared by game and by each Pokémon's name, level and moves: 7,106 with a team, 4,535 distinct, 1,990 of them on two or more pages. 416 parsed with no team.
- za-textport `Raw/trdata_array.json` at `0eb14d7`: 3,557 rows, 3,195 distinct apart from the ID, 5,813 of 8,005 Pokémon with no moves listed, 856 alphas, 67 class IDs, 443 rows with the Mega flag and 105 with `LastHandMega`.
- Z-A join by species and level: of 352 blocks, 164 matched one row, 101 more than one and 87 none. 182 IDs were matched. Of the 22 class IDs reached, 19 had one class.
- pret, read on 2026-12-27 from each default branch: pokered and pokecrystal `data/trainers/parties.asm`; pokeruby, pokeemerald and pokefirered `src/data/trainers*.h`; pokediamond `files/poketool/trainer/trdata.json`; pokeplatinum `res/trainers/data` (928 files), with `res/trainers/frontier` (315 trainers, 951 Pokémon sets); pokeheartgold `files/poketool/trainer/trainers.json` (738). None has a licence for its data. pokegold and pokeyellow hold `data/trainers/parties.asm` too, opened after audit round 1. In pokegold DVs are a table of their own, `dvs.asm`. pret has no public pokeblack repository.
- Pokemon-XD-Code's file list: trainer files are Swift tool code and pictures only.

## Audit

Round 1, two seats (GPT skipped: too few Copilot credits). Both found that battle type, items and flags could not change on a rematch; fixed. Gemini also found Yellow, Gold and Silver unchecked and the pret repositories missing from ADR 0005; both fixed. Minor problems, all fixed: Z-A IDs not tied to a team, count and size differences unexplained, the join key worded two ways, IDs for two people or no place, and the currency of a zero prize. None was declined.

Round 2: both seats approved with no problems, claude-opus-5-6 at 9 and gemini-4-neon at 9.
