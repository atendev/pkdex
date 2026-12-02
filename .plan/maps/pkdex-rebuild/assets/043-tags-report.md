# 043 Tags and formes index region: decision report

Branch `t3/043-tags-auto-mode-h1`. Audit: council single mode (Claude seat), APPROVE in round 2 with score 8. Round 1 scored 7 (DISAPPROVE). One minor problem declined.

## Decisions

### 1. Where tags are computed
- Question: which step owns species tags?
- Options: extend `species-formes`; add a step after it.
- Choice: new `species-tags` step that reads `speciesBase` (the output of `species-formes`) and outputs `species` and `tagFindings`. Evolutions stay an input of the step graph, so `starter` expands after chains exist.
- Made by: implementer. Audit: approved.

### 2. Source of legendary, mythical and baby
- Question: add a source, or reuse one?
- Choice: reuse the PokeAPI `species` seed and extend its selection with `is_legendary`, `is_mythical` and `is_baby` (`sources.ts`, `rawTypes.ts`). No new source. The source cache needs a refetch of `species`; the manifest entry changed.
- Made by: implementer. Audit: approved.

### 3. Curated tables
- Question: how are the paradox additions and starter roots stored?
- Choice: `tables/paradox-additions.json` (4 entries) and `tables/starter-roots.json` (27 roots), validated by `TagTableSchema`. An unknown ID fails the build. Starters expand along the stored evolution model. Partner Pikachu and Eevee are not roots.
- Made by: implementer. Audit: approved.

### 4. Cross-checks
- Question: do disagreements between sources fail the build?
- Choice: report-only, as spec 6.6 says. Legendary and mythical against @pkmn, paradox against the English PokeAPI genus. Measured: no disagreements. Counts: starter 81, legendary 71, mythical 23, paradox 20 (16 @pkmn, 4 table), baby 19, ultra-beast 11.
- Made by: implementer. Audit: approved.

### 5. Koraidon and Miraidon in the paradox cross-check
- Question: is the hard-coded exclusion a curated table that needs reason, date and evidence?
- Raised by: council seat, round 1, blocking.
- Choice: it stays a constant. It is report-only and never feeds a tag, and spec 6.6 calls it a "documented exclusion". The doc comment now carries the reason, the check date and the evidence. Seat dropped the problem in round 2.
- Made by: main thread. Audit: approved.

### 6. Validation
- Choice: `checkTags` fails on exclusive pairs (legendary with mythical, baby with either, ultra-beast with paradox) and on a declared tag no record carries unless `exceptions/tags.json` has an entry. The file ships empty and loads through the exceptions loader (file stem `tags`).
- Made by: implementer. Audit: approved.

### 7. Formes index
- Choice: `buildFormesIndex` adds `region` and copies no species tags. Output key `formesIndex`; no file is written yet. `data/` is tracked and stale, so it was not regenerated.
- Made by: implementer. Audit: approved.

### 8. Legacy code
- Choice: delete `scripts/build/tags/` (the heuristic tag builders). Add a `pokemon-final` pass-through step.
- Made by: implementer. Audit: approved.

## Declined minor problems
- Genus read from `pokemonspeciesnames[0]` with no English filter in `tags.ts`. The selection filters to `en` at `scripts/pipeline/sources.ts:76`. Declined, one seat.

## Evidence
429 tests pass (`bun test`), `tsc` clean, offline full build passes the golden gate. Goldens: `tests/golden/species.json` (bulbasaur chain, charizard, gouging-fire, koraidon) and `tests/golden/formes-index.json`.
