# Ship raids and event outbreaks: decision report

Auto mode. Every choice below was made by the agent while building and audited by the council. None reopens ticket 012.

## Decisions

| Question | Options | Choice |
| --- | --- | --- |
| Shellos East and Alcremie creams in outbreaks | ticket 012's shape, which drops them; add `appearance` | `EventOutbreak.appearance`. |
| Dynamax Level of ordinary dens | a range; omit | Omitted, because it varies. |
| Random Tera type, gender, shininess | marker values; omit | Omitted. |
| Fixed or ranged size | one number; `{min, max}` | `scale` is `{min, max}`. |
| Weather and ribbon values | numbers; slugs of PKHeX's enum names | Slugs. `ribbon` is such as `rowdy-mark`, because pkdex has no ribbon records. |
| Rows equal once the event number is dropped | keep both; one row | One row. |
| A move number a Shadow move shares (found by the council) | last one wins; leave Shadow moves out of the map | Left out, through the existing `movesByNumber`. |
| The same bug in the one-time Pokémon and event gifts of ticket 017 | leave; fix here | Fixed here. 46 moves of special encounter rows in main series games were Shadow moves. Both features are unreleased. |

## Audit

Council with two seats: claude (`claude-opus-5-6`) and gemini (`gemini-4-neon`). GPT was skipped for low quota.

| Round | Blocking problem found | Fix |
| --- | --- | --- |
| 1 | Both seats: raid moves 356 to 373 shipped as XD Shadow moves | `movesByNumber` in all three places, with tests |
| 2 | Gemini: one gate test failed. Its event count of 2043 included 51 duplicate gift events with a Shadow move in them | count is 1992 |
| 3 | None. Claude approved with 9, Gemini with 9 | |

Minor problems, all fixed: no test for the shared number; ordinary dens with no place were not documented; a Crystal den field with an unusual value could be skipped without failing.

## What was not verified

- The build read cached sources, with the older PokeAPI cache. Five golden records differ from a build in game text only, so `tests/golden/` was rewritten for the build and restored.
- `manifests/` were not rebuilt from fresh sources. Only the new `pkhexRaids` records are committed.
- Which weather, size and ribbon values the games use was not checked against play.
