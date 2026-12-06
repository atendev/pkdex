# 028 IDs, crosswalk and schemas: decision report

Branch `t3/pkdex-rebuild-ids-schemas-4`. Repo rules used: wayfinder-runner gates, with the master's changes (no commit question, no CI, single-seat council).

## What shipped

- `toId` (spec 5.1), a lint test over every ID the build emits, and `sourceIds` helpers.
- A checked-in crosswalk (`crosswalk/crosswalk.json`) with loader and validator. It covers the map, appearance, merge, split and drop kinds. The 12 default-appearance entries and Alcremie's nine cream merges are in it.
- Runtime schemas for every entity, TS types inferred from them, key-order output, JSON Schema export.
- A referential-integrity pass (5.6). Tests cover it against fixtures.
- A paged `pokemonForms` source (1579 rows, equal to its count). All 21 crosswalk row names exist in it, and a fixture test asserts that.
- Legacy slug code deleted (`slugify`, `deSlugify`, `toSlug`, `showdownSlugify`, `SHOWDOWN_SLUG_OVERRIDES`, `DEFAULT_FORM_SUFFIXES`, `POKEAPI_SLUG_MAP`, `normalizeSlug`). Callers use `toId`.

Evidence: `bun test tests/ids tests/schema` gives 107 pass. `bun run test` gives 251 pass and 1 fail, the `learnsets > getAllLearnsets - filter by generation` test, which belongs to ticket 039. `tsc` shows only the two baseline `EggGroup` errors (ticket 039). `bun run build --offline` succeeds.

## Known transitional regression

Deleting `POKEAPI_SLUG_MAP` and `DEFAULT_FORM_SUFFIXES` lowered the match counts in the transitional `scripts/build/supplement.ts`, measured offline against master:

| Measure | Before | After |
| --- | --- | --- |
| Supplement forms matched | 1337 | 1262 |
| Supplement forms unmatched | 14 | 89 |
| Learn records matched | 610527 | 606492 |
| Learn records unmatched | 55283 | 59318 |

029 core entities owns completing crosswalk `map` entries as it builds the forme set.

## Decisions

1. **Suffix stripping or crosswalk entries for old form names.** Options: keep `DEFAULT_FORM_SUFFIXES`; strip suffixes by rule; use explicit crosswalk entries only. Spec 5.7 bans suffix stripping, so explicit entries only. Made by the implementer.
2. **Wire a partial crosswalk `map` set into `supplement.ts` to hold the counts, or ship the regression.** The council seat asked for one of the two in rounds 1 and 2. The master chose to ship the regression. The supplement step is transitional, 029 replaces it, and spec section 17 says legacy slug code is deleted and never repaired. Made by the master. The council seat was told this is settled and not blocking.
3. **Fetch `pokemon-form` rows to validate crosswalk names.** Options: trust hand-written names; fetch the source. A paged `pokemonForms` source was added so every `row` name is checked against real data. Made by the implementer after audit round 1.
4. **Merge targets.** An ID or a (forme, appearance) pair, as the ticket asks. Alcremie's nine creams merge onto pairs. Ticket 026 settled this.
5. **Typed Hidden Powers.** The test expects them to share the id `hiddenpower`, since `toId` strips punctuation and spaces. Round 1 raised this as a bug. It was rebutted with evidence from `toId` and the @pkmn names.
6. **CONTEXT.md.** No term changed, so no edit.

## Audit

Single-seat council (Claude seat, haiku). Gemini and GPT seats not run.

| Round | Verdict | Score | Result |
| --- | --- | --- | --- |
| 1 | DISAPPROVE | 5 | Three problems fixed (schema, integrity and `toId` lint tests, `pokemon-form` fetch). Problems 4 to 7 rebutted or declined. |
| 2 | DISAPPROVE | 6 | One blocking problem: the supplement regression. Settled by the master (decision 2). |
| 3 | APPROVE | 8 | Five minor problems. All declined or rebutted below. |

Round 3 minor problems:

- `checkIntegrity`, `checkCrosswalk` and `checkUniquePokeapiIds` have no call site in the build. Declined. Wiring them is the validate stage of the pipeline, and the entity builders that feed it arrive with 029 and later tickets. The ticket asks for the checks and their tests.
- Builders still emit the old `@types` shapes with no `sourceIds` or `introducedIn`. Declined for the same reason. 029 and later tickets rebuild each builder onto the schemas.
- Key-order output is not enforced. Rebutted. `tests/schema/schema.test.ts:72` ("parsed output follows schema key order, not input order") enforces it.
- `scripts/build/pokedex.ts` names from `Dex.species.get(variant).name` replacing `deSlugify` may differ for variants @pkmn does not know. Declined. The seat marked it unverified, and the offline build and existing tests pass.
- `scripts/build/learnsets.ts:376` behaviour of `toId(Dex.moves.get(id).name)` for an unknown ID. Declined. The seat marked it unverified, and learnset tests pass.

Minor problems declined: 5 in round 3 (plus the round 1 nits on Gen cap and pokedex name).

## Surfaced

- Decision ticket: 180 `pokemon-form` default rows have no crosswalk entry (for example `mothim-plant`, `cherrim-overcast`, `arceus-normal`). What rule closes the `pokemon-form` resource check for them? Blocked by 029 core entities.
