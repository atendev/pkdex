---
type: task
blocked_by: [127]
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:25:33Z
assets: [../assets/127-bdsp-route-encounters-report.md]
---

# Fill the Great Marsh daily encounter rates

## Question

[Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia](./127-bdsp-route-encounters.md) surfaced this. The BDSP fill left 20 Great Marsh daily rate rows (section "Changing Pokémon", rate 3/32) with no area. Decide where they ship and fill them.

## Handoff

Branch `t3/great-marsh-daily-rates`, work commit `4220bd9` (a `wip:` commit on top of `28b241e`). Audit round so far: 0. No council has run.

**Done (implemented, tests pass, typecheck clean, `docs:check` not runnable here because `dist/` is missing):**
- Decision: the 20 "Changing Pokémon" rows ship in all six `great-marsh-area-N` areas, as `walk` rows at rate 10, conditions `great-marsh-daily-slot-N-of-32` plus `story-progress-before-national-dex` (pre list) or `story-progress-national-dex` (post list). Same shape PokeAPI uses for Diamond, Pearl and Platinum, so no new vocabulary slug. The page's "3/32" is the chance the game picks the Pokémon for an area that day, not an encounter rate. The 10 is the rate the page's text gives a picked Pokémon (read once from the live page, revision 4663909, one request, client name `pkdex-data-build`).
- `scripts/history/bdspExtract.ts`: optional `div` on a row (toId of the last `catch/div` label), Great Marsh page at version 2 only.
- `scripts/history/bdspEncounters.ts`: `DAILY` and `DAILY_LISTS` constants and the daily branch. A bad rate cell or unknown list is a `bdsp:rows` error.
- `tables/bdsp-encounter-areas.json`: `Changing Pokémon` entry for the six areas. Fixture `tests/fixtures/pipeline/bulbapedia.json.gz` patched (div on 14 rows, page hash).
- Tests in `tests/history/bdspEncounters.test.ts` and `bdspExtract.test.ts`. Docs: `docs/limitations.md`, ADR 0005, `CHANGELOG.md`.
- A fixture build gives 240 rows (120 per game, 20 species x 6 areas), all 20 pass PKHeX.

**Not modelled, stated in limitations.md:** a picked Pokémon already regular in the area is met at 10 higher; Marill and Quagsire lose 5 each. Say so in the report as declined scope.

**Left, in order:** run `deslop` (base `wayfinder/all-generations-master`), then `council-audit` rounds 1 to 5 against the ticket Done-when (the Question: where they ship, fill them), then write `## Answer`, the decision report `.plan/maps/all-generations/assets/145-great-marsh-daily-rates-report.md` (no unslop), run the Timing close (`wf-time.py close --slug all-generations --ticket 145`), delete this Handoff section, commit, push (no force), return DONE. Map.md is left alone: return the Decisions line to the master.

**Traps:** never leave a `data/` dir or a changed `src/generated/encounters.ts` from `bun run build:fixtures` (it drops vocabulary: `git checkout src/generated/encounters.ts`, `rm -rf data`). `bun install` is already done in this worktree. Surfaced ticket candidate: none yet; consider "model the Great Marsh already-present +10 and Marill/Quagsire -5 compensation" only if the council asks.

**Read first:** `scripts/history/bdspEncounters.ts` (DAILY block and the daily branch), `scripts/history/bdspExtract.ts` (DIVISION), the two test files, `docs/limitations.md` BDSP section.
