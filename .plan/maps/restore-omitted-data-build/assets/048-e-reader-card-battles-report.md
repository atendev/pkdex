# Say which trainer battles need an e-Reader card: decision report

Auto mode, as a child of a wayfinder-master. "Stand-in" is the grilling subagent that answers for the owner. The two questions first went to the owner's question box, whose reply was to decide them in auto mode with the stand-in and the council.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Mark card battles? | a flag; `eReaderCards: 1`; docs only | a flag on `condition` | stand-in |
| Its name | `eReaderCard`; `eReader` | `eReader`, which the Shadow Pokémon record already uses for the same thing | stand-in |
| Rename `eReaderCards`? | `eReaderTrainers`; keep | keep, as ticket 034 of the decision map named it. The stand-in first chose to rename, then agreed after seeing that decision | stand-in |
| Flag on the 4 replacement trainers? | yes; no | no, they have no card of their own | stand-in |
| Mark `list()` rows? | yes; no | no | stand-in |
| How the build knows | page rule; a new table column | one shared page rule, `isCardPage`, and a test that `Card e Room` is still a page that is read | stand-in |
| `@source` of both keys | `tables/trainer-conditions.json`; `bulbapedia` | `bulbapedia`: that table holds neither key | stand-in, builder |

## Sources

Bulbapedia's pages in the saved source cache. pret's `pokeemerald`, `src/ereader_helpers.c`, function `TryWriteTrainerHill_Internal`, read on 2027-01-01 for the replacement trainers. Nothing was fetched from Bulbapedia.

## Checks

- Two full offline builds, before and after, from a copy of the cache saved by ticket 042. Both have 14,076 battles with the same IDs. Only `condition.eReader` differs, on 594 battles; every other data file is the same, apart from `manifest.json`.
- No `japan` battle of a card page is without the mark. The 19 unmarked `japan` battles are 8 of Trainer Hill, 6 of Trainer Tower and 5 of the World Tournament.
- `bun test tests`: 2,300 pass, 13 skip, 0 fail. The skips are tests that need a built `data/` or `dist/` folder or a `zip` program, or that switch off once the changelog has a 0.2.0 section; which skip hit each test was not looked up. With `dist/` built, `bun run docs:check` passes. Type check passes. After the last text fix only the trainer, docs and release tests, the type check and `docs:check` were run again.
- Both builds needed the entry for `phenac-city-miror-bpeon-trudly` in `tables/trainer-ids.json`, which another ticket adds. It was added in scratch copies only.

## Audit

Council approved in round 1. `claude` is `claude-opus-5-6`, 8. `gpt` is GitHub Copilot's default model, because `gpt-6.1-sol` is not offered, 9. `gemini` was skipped: weekly quota used up.

Fixed, minor: the text of `eReaderCards` now counts card trainers, as pret's code does, and not cards. Declined: none.
