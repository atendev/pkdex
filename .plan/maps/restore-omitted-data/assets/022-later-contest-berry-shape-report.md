# Report: How later contest values and per-game berry values ship

Ticket: [022](../tickets/022-later-contest-berry-shape.md). Auto mode, 2026-12-27. The grilling stand-in answered in two rounds; no question needed the user.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Contest shape | a block per system; flat extra keys; history | block per system, under `contests` | stand-in |
| BDSP effects | structured fields and own label; label only | structured fields and own label | stand-in |
| Berry shape | rows that name their games; history; one mixed list | rows, growth and taste apart | stand-in |
| Growth unit | total hours; hours per stage | total hours, PokeAPI only as a check | stand-in |
| Dream World hours | 1.5 times Generation 4; leave out | ship: the source states the rule | stand-in |
| Mutation | on the result's X and Y row; on the parents | on the result | stand-in |
| Damaged BDSP yields (Oran, Wiki) | correct with a cited table; leave empty | correct | stand-in |
| Holes | no row for a whole game, marker for a single hole; no row for both | first | stand-in, over the agent's proposal |
| Smoothness in Sword and Shield | leave out; copy the "IV/VIII" row | leave out | agent, accepted |
| Hyper berries | items; side file; leave out | 33 items | stand-in |
| e-Reader berries | on `enigma-berry`; 12 items; leave out | on `enigma-berry`, held effects as facts | stand-in, over the agent's proposal on effects |
| Arceus farm | all seven harvests; berries only | all seven | stand-in |
| Curry rarity | ship; leave out | ship | stand-in |
| Names for ORAS contest types | `spectacularName` | add | agent |

## Checks run

- `pokeruby` and `pokeemerald` contest tables: 354 moves, no difference. PokeAPI's types match them, and its 235 combo pairs match apart from one the script misread (Leer into Stomp, present in both games).
- `pokediamond` `waza_tbl.json` against PokeAPI: 467 moves, no difference in contest type or effect number. `pokeplatinum` holds both fields per move; one file was read, and the rest are left to the build.
- `pokefirered` and `pokeemerald` berry tables: 43 berries, no difference in firmness, size, yield, hours, flavors or smoothness.
- Super Contest Show: 512 moves in 17 effects, all joined to pkdex move IDs, 25 on the groove effect.
- Curry rarity: 53 berries, all in the "Generations IV and VIII" flavor table of 67. The other 14 are not in the curry table, so they get no Sword and Shield row.
- No berry or contest field is in `src/` yet, so ticket 009's shapes could change freely.

## Audit

Round 1: Claude (`claude-opus-5-6`) 7, Gemini (`gemini-4-neon`) 6. GPT was skipped: 17 Copilot credits left.

| Problem | Seat | Result |
| --- | --- | --- |
| Kee and Maranga have no smoothness, and their "VIII" flavors were given to BDSP | both, blocking | fixed: flavors go to Sword and Shield, BDSP holds markers |
| The `docs/limitations.md` list left out the markers and did not name the two Dream World yields | Gemini, blocking | fixed: Bluk and Nanab, and every marker is listed |
| The two Dream World pages with their own hours were not named | Claude, minor | fixed: Bluk and Nanab, both 12 hours, equal to the rule |
| PokeAPI rows 2278 and 2279 missing from the check | Gemini, minor | fixed |
| Single-source list incomplete | Gemini, minor | fixed |
