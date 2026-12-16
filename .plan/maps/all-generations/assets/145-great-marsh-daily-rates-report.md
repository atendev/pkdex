# Ticket 145: Great Marsh daily encounter rates

Branch `t3/145-great-marsh-daily-rates` (from `10b891d` of `t3/great-marsh-daily-rates`). Read by the master only.

## Requests to Bulbapedia

- One request for the Great Marsh page (revision 4663909), client name `pkdex-data-build`, 5 s pace, in the first thread. The page was already requested once by ticket 127, so it is the only page requested twice. The first read had dropped the `{{catch/div}}` labels the daily rows need. This thread: none.

## Decisions

| # | Question | Options | Choice | Who | Audit |
|---|----------|---------|--------|-----|-------|
| 1 | Where do the 20 rows ship? | all six `great-marsh-area-N` areas; one area; skip | all six, as PokeAPI writes Diamond, Pearl and Platinum | main thread | approved |
| 2 | What is "3/32"? | the encounter rate; the chance the game picks the Pokémon for an area that day | the pick chance, so it goes in a `great-marsh-daily-slot-N-of-32` condition | main thread | approved |
| 3 | The rate of a picked Pokémon | 3/32 as a percent (no whole percent); 10 from the page text | 10, the rate Bulbapedia's text gives a picked Pokémon, a constant (`DAILY.rate`) | main thread | approved; minor "constant, not read from the page" declined |
| 4 | New vocabulary? | new slugs; PokeAPI's existing slugs | existing slugs (`great-marsh-daily-slot-N-of-32`, `story-progress-before-national-dex`, `story-progress-national-dex`); the slot slug is already in `src/generated/encounters.ts` | main thread | approved |
| 5 | How does the extractor know the list? | read `catch/div` labels; hand table of species | read the last `catch/div` label as optional `div`, Great Marsh page at version 2 only; unknown list or bad cell is a `bdsp:rows` error | main thread | approved; minor "label regex vs splitArguments" declined |
| 6 | PKHeX agreement | skip for daily rows; same check | same check as every row: 20 of 20 pass | main thread | approved |
| 7 | Not modelled | model the +10 and -5 compensation; state it | state it in `docs/limitations.md`, no ticket surfaced | main thread | approved; minor "disclosed, acceptable" noted |
| 8 | ADR request tally | leave; update | updated: the Great Marsh page requested a second time | gemini seat, main thread | fixed in round 2 |

## Result

- 240 rows (120 per game), all 20 species pass PKHeX. `bun test tests`: 1631 pass, 0 fail (the three `build:fixtures` leftover failures are gone), `tsc --noEmit` clean.
- Council: round 1 claude APPROVE 8, gemini APPROVE 8; round 2 claude APPROVE 8, gemini APPROVE 9. gpt skipped (Copilot credits 18).
- Declined minors: 3 (rate 10 constant; `DIVISION` regex against `splitArguments`; Marill and Quagsire disclosure, noted).
