# Decision report: ship battle facility pools

Ticket: [024](../tickets/024-facility-pools.md). Built in auto mode.

## Decisions made while building

All by the agent in auto mode, and all checked by the council.

| Question | Options | Choice |
| --- | --- | --- |
| Platinum, HeartGold and SoulSilver lists (ticket 029 expected 93 to split by game) | split; share | share: Platinum's pret list equals the page's for the trainer of that name, HeartGold's by number. The build fails if not |
| 61 Diamond and Pearl lists that differ from pret | page; pret | pret, recorded in `tables/battle-facilities.json` |
| The `MAX` rank | text; number | 11 |
| Special Tree trainers, BDSP Master Class bosses, the pair "Edmund and Edmund" | pools; not | left to trainer battles; the pair cannot be picked |
| EVs of one trained stat | 255; per game | per game: Ruby and Emerald 254, Generation 4 255 |
| Emerald Battle Factory IVs | leave out; read pret | read from `src/battle_factory.c` (first built without them) |
| Factory rows, two counters in one `battles` field | new field; rows | rows per round of seven; a one-battle row is the round's last trainer |
| Trainer pages' natures that differ from the full list's with no stat effect (333 rows) | fail; tolerate | tolerate, the full list's ships; listed in limitations |
| Classes missing from `trainers/classes.json` | separate file; merge | the trainers step merges them, so `battle-facilities` runs first |
| IVs no page states | estimate; leave out | left out |
| BDSP Master Class Double pages | skip; add | four added to `tables/facility-pages.json` |
| Bulbapedia fixture grew from 0.2 MB to 2 MB | trim; keep | keep |

## Audit

Claude (claude-opus-5-6) and Gemini (gemini-4-neon). GPT skipped: Copilot had 17 credits left. Two rounds of five.

- Round 1: both disapproved (5 and 6). Fixed: one-stat EVs, unconfirmed EV rule, Factory IVs, Platinum check by name, silent joins, class IDs, `unusedNature` in trainer lists, the prose check, the Pike `group` docs.
- Rebutted: "no condition table". `tables/trainer-conditions.json` reads free-text notes of trainer pages; facility pages have none, and unknown headings fail the build.
- Round 2: both approved (9 and 9). Gemini's first round 2 run failed on quota; the retry answered.

## Declined

- No `dex.battleFacilities` test that runs without `data/` (Gemini, minor): the lookup is tested against a build, like the other lookups.

## Not checked

No build from fresh sources was run. The data was checked on a fixture build.
