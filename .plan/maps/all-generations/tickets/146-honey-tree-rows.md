---
type: task
blocked_by: [127]
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:56:40Z
assets: [../assets/127-bdsp-route-encounters-report.md]
---

# Fill the Honey Tree encounter rows

## Question

[Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia](./127-bdsp-route-encounters.md) surfaced this. The BDSP fill left 19 Honey Tree rows with no PokeAPI area. Decide how a Honey Tree encounter is recorded and fill them.

## Handoff

Branch `t3/146-honey-tree-rows`, base `a9f54df` (master branch). Council round 0 (no audit yet). Context tag `wfm-all-generations-146-1797425899`.

**Design (decided, built, unit-tested):**
- Honey Tree rows ship as `honey-tree` method rows (PokeAPI method) in the 21 tree areas, listed in `tables/bdsp-encounter-areas.json` under `bdsp-honey-tree` (section `""`). Each of the 21 trees is its own area (Route 205 N/S, 206-209, 210 N/S, 211 east, 212 N/S, 213-215, 218, 221, 222, Valley Windworks, Eterna Forest, Fuego Ironworks, Floaroma Meadow).
- The page's two tables (`div` `non-munchlax-tree` / `munchlax-tree`) are two tree kinds; which tree is a Munchlax tree is per save, so every area gets both. Munchlax rows carry NEW condition `honey-tree-munchlax`; normal rows have none. PokeAPI's `honey-tree-group-a/b/c` are Gen 4's own split and are not used.
- "None" rows (dex 0) are left out (`Honey Tree row for no Pokémon`). Rates that are no whole percent (Aipom 5.5, Cherubi 7.5 normal; Heracross 3.5, Wurmple 11.5 Munchlax) are left out per decision 10 of ticket 127 (`rate` is `z.number().int()`); no rounding. Surface a follow-up (grilling): how fractional encounter rates ship.
- Code done: `scripts/history/bdspEncounters.ts` (HONEY const, `Honey` method), `bdspExtract.ts` (Honey Tree page version 2), tests in `tests/history/bdspEncounters.test.ts` and `bdspExtract.test.ts` (27 pass), fixture `tests/fixtures/pipeline/bulbapedia.json.gz` patched with the re-extracted Honey Tree page (revision 4571069), new slug added by hand to `src/generated/encounters.ts` and `api/pkdex.d.ts`.
- One request made to Bulbapedia (Honey Tree page, revision 4571069, `pkdex-data-build`, no other). Wikitext saved at scratchpad `.../scratchpad/honey.wiki` (may be gone).

**Left, in order:**
1. Docs: `docs/limitations.md` (lines 41, 67 table rows and the "Not shipped" bullet near 238: drop "the Honey Tree"; add a Honey Tree bullet with the above, incl. the fractional-rate skips and that normal/Munchlax are both shipped), `tables/encounter-coverage.json` (lines 108, 118 notes: drop "the Honey Tree"), ADR 0005 (a "Honey Tree rows (ticket 146)" paragraph after the Great Marsh one; Requests: Honey Tree page requested a second time at extract version 2, because the first read dropped `catch/div`), `CHANGELOG.md` Unreleased bullet (Data: rows, new condition `honey-tree-munchlax` additive in `EncounterCondition`).
2. Run `bun test tests`, `bunx tsc --noEmit`, `bun run docs:check`; `bun run build:fixtures` to see row counts, then restore `src/generated/encounters.ts` (keep my one-line slug add: re-apply after restore) and remove `data/`. Check `api/pkdex.d.ts` test passes.
3. Deslop, council-audit (up to 5 rounds), write report `.plan/maps/all-generations/assets/146-honey-tree-rows-report.md`, run Timing close, record resolution in the ticket (delete this section), commit, push without force, return DONE.

Read first: `scripts/history/bdspEncounters.ts`, `tests/history/bdspEncounters.test.ts`, the ticket 145 report.
