# Implement Pokédexes: decision report

Ticket: [Implement Pokédexes](../tickets/045-pokedexes.md). Two threads built it. Gate: the wayfinder-runner council audit in single mode (Claude seat only). Gemini and GPT seats did not run.

## Result

The `pokedexes` step builds the 34 PokeAPI dexes from the source cache. All but `conquest-gallery` ship, as `{species, number}` entries under PokeAPI-name IDs. The step also builds the `pokedexes/index.json` data, the `species-pokedexes` reverse index (7,810 pairs, 164,406 bytes minified, largest dex 36,600 bytes) and per-version-group `pokedexCoverage` (30 present, `colosseum` and `xd` no-dex). Every section 11.7 check runs and throws one combined error. `bun run test` passes 318 tests, `tsc` is clean, and golden records exist in `tests/golden/pokedexes.json`.

## Decisions

1. **Region set.** Question: spec 11.4 checks each region against PokeAPI's `region` table, but no such table is fetched. Options: add a `region` source, or derive the set from the regions on `rawGames` version groups. Choice: derive it. A new source would edit `sources.ts`, which tickets 030, 031 and 033 also edit, and needs a network fetch the offline cache cannot serve. Made by the implementer. The council raised the weaker check as minor, and the main thread declined it. A follow-up is surfaced.
2. **Closed `pokedex` resource.** Question: what is the known-ID set for exact matches? Options: a fixed list of IDs, or the slug-valid, non-dropped row names. Choice: the row names. The ID is the PokeAPI name verbatim, so there is no separate target list. A new slug-valid dex ships, and a name that is not a slug fails with "no match and no entry". `conquest-gallery` is a crosswalk drop, and a stale drop fails. Made by the implementer. The council called this circular in round 1 (blocking). The main thread rebutted it with spec 11.2 and the tests, and the council dropped it in round 2.
3. **Coverage table.** Question: where do `no-dex` and `not-in-sources` come from? Choice: `tables/pokedex-coverage.json` in the encounter-gap format, with two `no-dex` entries (`colosseum`, `xd`), each citing the PokeAPI version-group URL. `present` is derived. A group with no dex and no entry fails, and an entry for a group that now has a dex is reported as stale. Made by the implementer.
4. **Stale-coverage notes.** The notes come back as a `pokedexNotes` step output, the same shape as the merged `coreNotes`. Nothing writes either yet. Reporting belongs to the writer work. Made by the implementer. The council raised it as minor, and the main thread rebutted it.
5. **Unova numbering.** Unova starts at 0. `PokedexSchema` entry numbers now allow 0. A gap after a dex's first number is an error. Made by the implementer.
6. **`champions`.** An entry in `exceptions/pokedex-numbering.json` says the roster is numbered by national dex, so each of its numbers must equal the species `num`. Made by the implementer.
7. **`national` introducedIn.** `national` has no version group, so `pokedex:national:introducedIn` is an `exceptions/absent-fields.json` entry, as spec 11.4 says. Made by the implementer.
8. **Deleted code.** `REGIONAL_OVERRIDES`, `PARENT_DEXES`, `EXPANSION_DEXES` and the synthetic dexes are gone from `src/types/pokedex.ts`. `Dex.getPokedex` in `src/dex/index.ts` lost its `includeDLC` argument. Made by the implementer.
9. **Output files.** `OUTPUT_FILES` gains `species-pokedexes.json` and `pokedex-coverage.json`. The per-record layout (`pokedexes/{id}.json`, `pokedexes/index.json`) is left to the distribution work. Made by the implementer.
10. **Full-graph build.** The full offline build cannot run. The natures source page (ticket 044) is in none of the caches. The `pokedexes` step builds offline with `--only pokedexes`, exits 0 and reproduces the counts above. Made by the main thread.
11. **README and legacy client.** The README still documents `regional-*` dexes and `includeDLC`, and the legacy `src/dex` client lost its `includeDLC` argument. Both are left to tickets 036 and 037. Made by the main thread.

## Audit

Council, single mode, Claude seat only. Three rounds.

- Round 1: DISAPPROVE, 6. One blocking problem (decision 2) and three minor ones.
- Round 2: DISAPPROVE, 7. The blocking problem was dropped. One minor problem was left: no build, test or type-check output had been shown.
- Round 3: APPROVE, 8. The seat saw the test, `tsc` and cached-build results.

Gemini and GPT: not run.

Declined minor problems:

- Region set derives from `rawGames` instead of a PokeAPI region table (decision 1).
- The golden file is a self-generated regression snapshot. It is what the ticket asks for, and the 11.7 tests use hand-built rows.
- Round 3: the figures 164,406 and 36,600 bytes were not re-measured that round. The 11.7 test assertions exist and pass in the 318.

## Surfaced

- README still documents `regional-*` dexes and `includeDLC` (ticket 037).
- The legacy `src/dex` client lost its `includeDLC` argument (ticket 036).
- Region validation uses version-group regions, not a PokeAPI `region` table. A fetched `region` source would tighten it.
