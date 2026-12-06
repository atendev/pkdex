# 029 Species and forme builders: decision report

Branch `t3/core-entities-species-forme-builders-1`, picked up from the handoff on `t3/core-entities-species-forme-builders` at `47acd6a`. Scope narrowed by the master: types, natures, the exceptions checks module and golden records moved to ticket 044. Repo rules used: wayfinder-runner in auto mode as a child of the master, council audit in single mode (Claude seat only). The Gemini and GPT seats were not run.

## What shipped

- `scripts/build/species.ts`: `buildSpecies` builds species and formes from the PokeAPI `pokemon` rows, the @pkmn Dex and the crosswalk. Every record is parsed with its schema, and any unresolved source throws, so no placeholder is ever written (spec 6.1).
- Pipeline step `species-formes` (outputs `species`, `formes`, `coreAbsences`, `coreNotes`) and the `species.json` and `formes.json` output files.
- `tables/forme-kinds.json` (353 non-default formes) and `tables/forme-triggers.json` (64 entries).
- `exceptions/forme-fixed-gender.json`, one entry, read by the step through the existing 12.4 loader.
- Schema: appearance `sourceIds` (spec 5.4) and `height` optional on formes.
- Crosswalk: 54 entries from ticket 040, 80 default `pokemon` rows and seven `minior-<colour>` rows.
- Tests: `tests/build/species.test.ts` (12 tests, added to the `test` script), four stale `tests/ids/crosswalk.test.ts` tests fixed, 55 pokemon-form rows added to the fixtures.
- Real build from the cache: 1,025 species, 1,378 formes. `tsc` clean, `bun run test` 264 pass.

## Decisions

| # | Question | Options | Choice | Made by | Audit |
| --- | --- | --- | --- | --- | --- |
| 1 | `vivillon-poke-ball` targets `vivillon/pokeball`, but @pkmn has Vivillon-Pokeball as a non-cosmetic species | keep it a forme and add the appearance separately; promote it to an appearance | A crosswalk `appearance` entry whose `${forme}-${appearance}` is a non-cosmetic @pkmn species becomes an appearance of the forme and leaves the formes. Vivillon-Fancy stays a forme | Master ruling, implemented by implementer | Approved |
| 2 | `oinkologne-f` fixedGender F fails the species ratio | drop fixedGender; change the ratio; exception entry; return STOPPED | PokeAPI gives `oinkologne` gender_rate 0 on both rows, so the data contradicts spec 4.5. One entry in `exceptions/forme-fixed-gender.json` (key, reason, date) keeps F and the source ratio | Master ruling, implemented by implementer | Approved |
| 3 | `ogerpon` and `terapagos` default formes carry @pkmn `requiredTeraType` with no link | error; ignore on defaults | Ignore @pkmn trigger fields on an unlinked default forme. A non-default unlinked forme still errors | Master ruling | Approved |
| 4 | Four Ogerpon Tera formes have no PokeAPI row, so no height | fail; optional `height`; placeholder | `height` is optional in the schema, the absence is recorded in `coreAbsences`, and the exceptions entries are left to 044. Spec 6.1 allows absence only through an exceptions entry, so 044 must add the four | Master ruling | Approved |
| 5 | Weight cross-check against PokeAPI, Vivillon-Fancy against Vivillon-Pokeball | build here; surface | Surfaced, not built | Master ruling | n/a |
| 6 | Pikachu caps: formes or appearances | appearances; formes | Formes of kind `alternate`, because @pkmn does not mark them cosmetic and PokeAPI has `pokemon` rows for them | Implementer | Approved |
| 7 | Builder tests against the full Dex | full Dex and full rows; subset Dex wrapper | A 19-species subset Dex with inline rows and filtered kind and trigger tables. The full build is checked by running the step | Implementer | Approved |

## Audit

Round 1: DISAPPROVE 7. Problem 1 (blocking) said `scripts/build/supplement.ts` lost its flavor-text code. Rebutted: the ticket says to drop `flavorText`, and the same branch removed `pokemonspeciesflavortexts` from the query and the raw types, so the code read a field that no longer exists. Round 2: APPROVE 8 (Claude seat; Gemini and GPT not run). One minor problem declined: the fixture files were outside the audit diff, so the fourth test fix was not checked by the seat. It is test data only and `bun run test` passes. Round 1 problems 2 to 4 (minor): the fourth crosswalk test was fixed through fixtures that the diff left out (explained), the row-existence test is scoped to `pokemon-form` entries on purpose (rebutted), and the Gmax and Giratina trigger assertions and the exact Alcremie count were added (fixed).

## Surfaced

- The 53 `evYield` and `baseExperience` absences (49 Z-A megas, 4 Ogerpon Tera), the 35 `weight` absences (34 Gmax, Eternatus-Eternamax) and the 4 `height` absences need exceptions entries in 044. The weight rule that excuses Gmax is a validator rule, not an entry.
- Oinkologne-F: the exception file is wired into the step but the staleness report in `build.ts` loads its own copy, so 044 should route the used-flag through the shared set.
- The weight cross-check needs `weight` in the PokeAPI pokemon query, which is not fetched.
- Vivillon-Fancy stays a forme while Vivillon-Pokeball is an appearance. The spec does not say why.
- Egg-group cross-check notes (three in `coreNotes`) are report-only.
