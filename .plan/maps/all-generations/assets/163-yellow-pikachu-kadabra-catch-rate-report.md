# Decision report: the Yellow Pikachu and Kadabra catch rate

Yellow ships catch rate 190 for Pikachu and 100 for Kadabra. PKHeX's 163 and 96 are held item numbers, not catch rates.

## Evidence

Checked 2026-12-23, pokeyellow at `b452f2ab07185075140061c5084ab866d5e4a794`, PKHeX at `cd20cbed`.

| Finding | Where |
| --- | --- |
| The species' catch rates are 190 and 100 | pokeyellow `data/pokemon/base_stats/pikachu.asm`, `kadabra.asm`. Its README and `roms.sha1` list the retail ROM it builds. The ROM was not built or read here |
| 163 is `LIGHT_BALL_GSC` (`$a3`), 96 is `TWISTEDSPOON_GSC` (`$60`) | pokeyellow `constants/item_constants.asm:224-225` |
| The game writes the Light Ball number over the starter's catch rate byte | pokeyellow `scripts/OaksLab.asm:1039-1040` |
| The game writes the Twisted Spoon number over an obtained Kadabra's | pokeyellow `engine/pokemon/add_mon.asm:171-177` |
| A battle takes the rate the ball formula uses from the base stats, not from that byte | pokeyellow `engine/battle/core.asm:6298`, `engine/items/item_effects.asm:314` |
| Kadabra is wild in Yellow, so the value matters in play | pokeyellow `data/wild/maps/Route8.asm:11-12` |
| Generation 2 reads the byte as the held item | pokeyellow `engine/pokemon/add_mon.asm:171` ("held item in gen 2"); PKHeX `PK1.cs:170`, `Gen2Item` |
| PKHeX names 163 "Light Ball" itself | `EncounterStatic1.cs`, `LightBallPikachuCatchRate`; `PK1.cs`, `IsValidCatchRateAnyPreEvo` |
| PKHeX's `rb` table, Bulbapedia and the top-level record give 190 and 100 | [ticket 129's findings](./129-bulbapedia-list-cross-check.md) and the fixture |
| These two are the only differences between pokeyellow and PKHeX's `y` table | all 151 species, all 10 fields, compared by script |

Why PKHeX's table holds the item numbers is not documented in the files read.

## Decisions

| # | Question | Options | Choice | By |
| --- | --- | --- | --- | --- |
| 1 | Which value ships? | 190 and 100; 163 and 96; `no-source` | 190 and 100: the field is the rate the ball formula uses | main thread, accepted by the grilling subagent |
| 2 | How does the build get it? | leave the two values unread; pin pokeyellow as a sixth pret source; hard-code; borrow the `rb` column | leave unread. A new `catchRate` field in the `unread` list of `tables/pkhex-formes.json`, for game `y` only, so Yellow shows the top-level value. A new source would add no other value. The `rb` column would wrongly change Dragonair (27) and Dragonite (9) to 45 | main thread, accepted by the grilling subagent |
| 3 | Do 163 and 96 ship elsewhere? | a note in `docs/limitations.md`; a new field | the note | main thread, accepted by the grilling subagent |
| 4 | Build here or in a task ticket? | here; a new ticket | here, it is two table rows and one field | main thread, accepted by the grilling subagent |

The top level comes from Scarlet and Violet, so decision 2 depends on those values staying 190 and 100. A test pins the values Yellow shows: its records start with a placeholder rate, and 190 and 100 come from the Scarlet and Violet rows of the committed PKHeX fixture.

## Checks

Type check and docs check pass. Tests: 1704 pass, 12 skip, 0 fail (full run before the audit; after the test fix, the two changed test files were run again and pass). The full data build was not run.

## Audit

Council in auto mode with two seats (gpt skipped: 17 Copilot credits left). Round 1: claude 8, gemini 8, both APPROVE. Round 2, after the fixes: claude 8, gemini 9, both APPROVE.

- Fixed: the test took the expected value as its own input (both seats). It now starts from a placeholder.
- Fixed: the Generation 2 held item claim had no evidence row (claude).
- Rebutted: a broken link to ticket 129's findings (gemini). The file exists.
- Declined: claude did not re-check the fixture values itself in round 2. They were read from the fixture by script here.
