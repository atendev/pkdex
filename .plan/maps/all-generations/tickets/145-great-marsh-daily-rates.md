---
type: task
blocked_by: [127]
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:25:33Z
assets: [../assets/127-bdsp-route-encounters-report.md, ../assets/145-great-marsh-daily-rates-report.md]
---

# Fill the Great Marsh daily encounter rates

## Question

[Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia](./127-bdsp-route-encounters.md) surfaced this. The BDSP fill left 20 Great Marsh daily rate rows (section "Changing Pokémon", rate 3/32) with no area. Decide where they ship and fill them.

## Answer

The 20 "Changing Pokémon" rows ship in all six `great-marsh-area-N` areas of Brilliant Diamond and Shining Pearl as `walk` rows at rate 10, 240 rows in all (20 species x 6 areas x 2 games). Each carries PokeAPI's `great-marsh-daily-slot-N-of-32` condition and, for the two lists the National Pokédex switches, `story-progress-before-national-dex` or `story-progress-national-dex`. No new vocabulary slug. This is the shape PokeAPI uses for Diamond, Pearl and Platinum. The page's "3/32" is the chance the game picks that Pokémon for an area on a given day, so it goes in the condition. The 10 is the rate Bulbapedia's text gives a picked Pokémon.

- `bdspExtract.ts` reads an optional `div` (the last `catch/div` label above a row); the Great Marsh page is at version 2. `bdspEncounters.ts` has the daily branch: a bad rate cell or an unknown list is a `bdsp:rows` error. All 20 pass PKHeX.
- Not modelled, stated in `docs/limitations.md`: a picked Pokémon already regular in the area is met at 10 higher, and Marill and Quagsire lose 5 each. The regular rows keep the page's printed rates.
- Docs: `docs/limitations.md`, ADR 0005 (a Great Marsh paragraph and the request tally: the Great Marsh page was requested a second time), `CHANGELOG.md`. Fixture `bulbapedia.json.gz` patched.
- Audit: council two-seat (gpt skipped for quota), round 2 APPROVE, claude 8, gemini 9. Report: [145-great-marsh-daily-rates-report.md](../assets/145-great-marsh-daily-rates-report.md).

Timing: wall 25m, active 23m, user 0s, wait 1m, blocked 0s | setup 2m, implement 15m, audit 3m (2 rounds), gate 3m | tools 90 (3 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 144k | cost $2.96 sonnet-5-5 + $0.01 haiku-5-5
