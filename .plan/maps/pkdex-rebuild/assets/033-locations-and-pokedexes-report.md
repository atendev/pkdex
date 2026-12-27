# Ticket 033: locations, areas and encounters, decision report

The ticket was narrowed to spec section 10. Pokédexes are ticket 045. The council ran in single mode (Claude seat only), so the Gemini and GPT seats did not run.

## Result

- `scripts/build/encounters.ts` builds games, locations, areas and merged encounters, the forme-encounters index data, the method and condition vocabulary, per-version row counts and the section 10.4 findings. It replaces `scripts/build/locations.ts` and `scripts/build/games.ts`.
- `tables/encounter-coverage.json` holds the curated coverage record.
- The `encounters` step replaces the `games` and `locations` steps. The location query lost its Gen 1 and 2 filter.
- Against the full source cache: 1,104 locations, 1,541 areas, 53 games, 0 errors, 40 rate-sum warnings, 8 unnamed-location reports, 1 dropped-rows report (2 rows).
- Tests: 20 new tests in `tests/transform/encounters.test.ts`, a trimmed fixture and golden records. The suite is 311 pass, `tsc` is clean.

Output sizes with the full cache (pretty-printed): `games` 28 KB, `locations` 252 KB, `locationAreas` 24.7 MB, forme-encounters 29.8 MB over all formes, largest single forme file 0.77 MB. File layout and sharding belong to ticket 035 (spec 13). `locationAreas` as one file is far past the 1 MB line, so 035 must shard it.

A full offline build is not possible in this worktree: the cache holds only the sources this ticket needs. Verification used `bun run build --offline --only encounters` and a direct `buildEncounters` run over the full cache.

## Decisions

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Coverage status for XY, SM and USUM | `present` with a #1454 note, or `partial` | `present` with note. Spec 10.3 says only ORAS is `partial` | implementer |
| 2 | How the coverage table relates to rows | List only curated gaps, or every version with rows | Every version with rows. An unlisted version with rows is an error, so a `none` version that gains rows also fails (spec 10.4) | implementer |
| 3 | Where dataset-wide notes (#1451, #695) go | A separate field, or on each game | On every game with rows, after the version's own notes | implementer |
| 4 | Name of a location with no English name | Fail, fall back to the PokeAPI slug humanized, or the area name | Humanized slug, reported (8 locations). Spec only covers unnamed areas | implementer |
| 5 | Doubled hyphens in PokeAPI names (`alola-route-1--hauoli-outskirts`) | Keep, or collapse | Collapse through `toId`. The PokeAPI name stays in `sourceIds.pokeapi`. A collision between two IDs is an error | implementer |
| 6 | Forme-encounters row shape | Encounter only, or with area and location | Carries `area` and `location` so a lookup needs no second read | implementer |
| 7 | Rows for a pokemon the crosswalk drops | Error, or skip and report | Skip and report. A crosswalk `drop` is an explicit decision with a reason (spec 4.3). Only an unmapped pokemon is an error | implementer, council round 1 raised it blocking, rebutted |
| 8 | Method and condition string unions | Generate into public types now, or collect the vocabulary and defer | Collect in `encounterVocabulary`, defer generation. Surfaced as a ticket | implementer |
| 9 | Absent region | `null` or omit | Omit. Spec 6 bans null for a missing source value | implementer, council raised it, rebutted |
| 10 | `build.ts` hooks | Ticket-specific code, or generic hooks | `warn` severity, any output named `*Findings` joins the findings, `countExtras` joins manifest entity counts, `reviewOnChange` flags a changed count | implementer |

## Council

Single mode, Claude seat on `haiku`.

- Round 1: DISAPPROVE, 6. One blocking problem (dropped rows, decision 7) and four minor.
  - Rebutted: decision 7 with the crosswalk drop reasons and the real count of 2 rows. Decision 9 with spec 6.
  - Fixed: the ORAS notes said "This change adds", which read as a claim about this diff. They now name the upstream pull requests. The 526 raw rows figure was checked against the cache. A test now checks the real coverage table against spec 10.3.
  - Accepted as already recorded: unions deferral (decision 8).
- Round 2: APPROVE, 8. One minor problem: the dropped-rows report gives a count, not the pokemon names or the crosswalk reason. Declined. The reasons live in the crosswalk entries, and the master can read them from there; naming them would restart the audit on a cosmetic change.

Final: COUNCIL APPROVE | round 2 | claude 8 | gemini not run | gpt not run. Declined minor problems: 1.

## Overlaps for the merge

- `scripts/pipeline/build.ts`: the four hooks in decision 10 touch the findings and manifest code. Tickets 030 and 044 edit the same file and the exception session. Keep both sides.
- `scripts/pipeline/steps.ts`: the `encounters` step replaces `games` and `locations`, and `OUTPUT_FILES` gains `locationAreas` and `formeEncounters`.
- `scripts/pipeline/sources.ts`: the location query and page size changed.
- `crosswalk/crosswalk.json` and `package.json` are untouched by this branch.
