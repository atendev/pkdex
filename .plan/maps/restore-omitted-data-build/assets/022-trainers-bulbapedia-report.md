# Ship trainer battles: decision report

All choices made by the agent (auto mode).

| Question | Options | Choice |
| --- | --- | --- |
| A generation-only game code or heading | every game; narrow by region; list | Narrow by the location's region, else a region word in the page name, else list |
| Two names for one person | keep two; merge on a word subset | Merge |
| Two pages of one named trainer that differ | keep two; merge | Merge; the trainer's own page wins, then a team block, then a location table |
| A table stating fewer conditions or teams | keep; fold into the fuller battle | Fold |
| `multi` for two opponents | always; only where a table says Multi Battle | Only where stated |
| pret values | join here; leave to ticket 023 | Left to 023 |
| A rematch with its own row or block | own battle; team of the battle it repeats | Team of the battle, where a note, a `Rematch` divider or a heading says so and place, class and name match. "Second battle" stays its own battle, as ticket 019 says for a rival's next fight |
| A fight that only some games have | own battle; team with `games` | Team with `games` |
| What an ID number counts | all games; one version group | One version group, so Zeke's ID is the one in ticket 019 |
| A battle the ID table lacks | number it silently; fail the build | Fail, and name the entry to add |
| A corrected Pokémon in the ID table | match it loosely; correct the entry by hand | By hand. The build fails and shows the new entry, and a loose match could reuse a number |
| Prizes with a unit or an item after them | drop; read the number and the unit | Read. Battle Points and Poké Coupons get their currency; items are a listed gap |
| Partners | leave out; read the heading | `role: "partner"` where a heading says so, without a prize |
| A name and a cell that note different rematches | the cell overwrites the name; only what both share | What both share, and the cell where the two share none. Two teams that hold for one rematch fail the build |
| "Subsequent battles" beside a "First rematch" | rematch 1 onwards; rematch 2 onwards | Rematch 2 onwards |
| Shadow Pokémon without a record | fail; list | List in the build report |

## Audit

First attempt: five rounds, verdict STOPPED. Rounds 2 to 5 each found real bugs, all fixed. The two round 5 fixes are not re-checked. Seats: claude (opus) rounds 2 to 5, gemini rounds 4 and 5, GPT skipped for quota.

Second attempt, round 1: claude (opus) DISAPPROVE 5, gemini DISAPPROVE 7. The four blocking and five minor problems were fixed or answered.

Second attempt, round 2: claude (opus) DISAPPROVE 6, gemini APPROVE 8. One blocking problem: 23 battles had two rematch teams that held for the same fight. Fixed, and the build now fails on it. Female forms marked `F` are read, and the page order of a moved battle is kept.

Second attempt, round 3: claude (opus) APPROVE 8, gemini APPROVE 9. Verdict APPROVE. GPT was skipped in every round of the second attempt because Copilot credits were low.

No build from live sources has run. The tables come from an offline run over saved pages.

## Declined

- Driftveil Charles -2/-4 and Elite Four Caitlin -5/-6 stay separate records: the pages give other game codes, or a different level.
- Fisherman Wilton's HeartGold and SoulSilver rematches stay separate records: two first fights share his name, and nothing says which one they repeat. `docs/limitations.md` states the rule.
- Camper Ethan's Ruby and Sapphire rows at Jagged Pass stay apart: the page calls two different teams the third rematch.
