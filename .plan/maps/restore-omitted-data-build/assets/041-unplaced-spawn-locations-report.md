# Place the spawn rows PokeAPI has no location for: decision report

Auto mode. The grilling stand-in (`opus`) made every choice, in two rounds. It marked nothing as needing the user.

## Decisions

| Question | Options | Choice | Reason |
| --- | --- | --- | --- |
| Crevasse Passage and Secret Hollow | own locations; a listed gap | own locations | The game numbers both places, and the rows are ready |
| Colonnade Hollow | own location; its rows under West Province (Area Two); a listed gap | own location | Its page names it and has its own table. Under the area, the cave's name would be lost |
| Later cases | a fixed list; a location for any page that joins to none | a fixed list | A renamed page or a typo would become a permanent ID |
| Areas | none; one each for the two Hisui places | none | Rows need only `location`; an area ID would be invented |
| Check against PokeAPI | cover all ten and strip `hisui` too; leave it | cover all ten | `hisui-crevasse-passage` would slip through today |
| PKHeX numbers 89 and 113 | leave the join table; add them | leave it | No shipped row uses them |
| Colonnade Hollow's weaker evidence | say so in the docs; leave it out | say so | Readers should know the name rests on one source |

## Evidence, checked 2027-01-01

- PokeAPI's API answers 404 for `colonnade-hollow`, `crevasse-passage`, `secret-hollow`, `paldea-colonnade-hollow` and `hisui-secret-hollow`. The cached list of 1,104 locations has no near match. It has 84 Paldea locations with no areas and 89 Hisui locations with one area each.
- PKHeX's `gen8a/text_la_00000_en.txt` has Crevasse Passage at line 90 and Secret Hollow at line 114, which are numbers 89 and 113 because the file counts from 0. `gen9/text_sv_00000_en.txt` has no Colonnade Hollow.
- Bulbapedia's Colonnade Hollow page calls it a landmark and one of the Ten Sights of Paldea, gives the Japanese name, and puts it in West Province (Area Two).
- The cached page extracts hold 16, 2 and 1 rows. Fourteen of the 16 are for both games, Larvitar is for Scarlet and Bagon for Violet, so 30 + 2 + 1 = 33 rows ship. All their species numbers are in PKHeX's wild files for the games.
- `buildPlaceSpawns` sets `area` only when a location has exactly one, and the lookup goes by forme, so a row without an area is reachable.

## Not verified

- No build was run with the three places. The 33 comes from the cached rows and the species number check.
- The three Bulbapedia pages were each read once through its API. The reader could not confirm the 5 second gap between the requests.
- No place name was checked in a game.

## Audit

Council approved in round 1. `claude` (`claude-opus-5-6`) 8, `gpt` (GitHub Copilot's default model) 9. `gemini` was skipped: weekly quota used up. Copilot no longer offers `gpt-6.1-sol`, and the reply did not name its model, so that seat is not confirmed to be GPT.

One minor problem, fixed: the docs list in the ticket left out the line of `docs/limitations.md` that names our own locations. None declined.
