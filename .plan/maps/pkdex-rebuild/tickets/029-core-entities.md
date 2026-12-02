---
type: task
blocked_by: [028-ids-and-schemas, 040-pokemon-form-default-rows]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T08:00:00Z
assets: []
---

# Implement species, formes, types and natures

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 4, 6.1 to 6.3, 3.2 (redaction list), 19.3. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the transform steps for species, formes (kind, battle-only flag, availability, forme-change triggers, no overrides), types and natures. Species and forme `tags` are owned by 043 and moves, abilities and items by 041 and 042, so leave those fields to them (the schemas from 028 already define them). Apply the text redaction list to species and forme prose, and drop `flavorText`, `habitat`, `spriteNum` and `evolutionChain`.

Also complete the crosswalk `map` entries until the supplement match counts recover (028 shipped a known dip: forms 1337 to 1262, learn records 610527 to 606492) and the closed `pokemon-form`/species resources have no unresolved rows, following the rule of 040 ([report](../assets/040-pokemon-form-default-rows-report.md)): write the `pokemon` crosswalk entries for the 80 default rows the report lists and for the seven `minior-<colour>` rows (target `minior`), and add the 54 explicit `pokemon-form` entries (1 Xerneas merge, `vivillon-poke-ball` appearance, 52 drops).

Done: species and forme builders register as the `species-formes` step, build from the cache, pass their schemas and the section 4/6.1 to 6.3 build invariants, and have unit tests; the crosswalk tests match the 54 entries from 040 and the supplement counts recover; the repo's tests and type check stay green. Types, natures, the exceptions file, the checks module and the golden records moved to ticket 044.

## Handoff

Branch `t3/core-entities-species-forme-builders` (merged 3cfac5e into master-branch c778fda; the tip is the `wip: 029 species builder` commit). Council audit round 0 (not run). Tag `wfm-pkdex-rebuild-029-1796188013`. Thread 3 stopped at 157k. **Scope is narrowed by the master: types, natures, exceptions file, checks module and golden records moved to ticket 044.** Remaining scope: species/forme builders, 4 old crosswalk tests, builder unit tests, tsc and bun test green, single-mode council audit, decision report, rewrite the `Done:` line (only that line of the Question), Answer pointing to 044.

**Setup:** `.cache/sources` copied from `t3-9b34ad67` (gitignored; `pokemonForms` page was refetched online, now cached). `bun install` done. Run `NODE_OPTIONS=--max-old-space-size=12000 bun run build --offline --only species-formes` (never writes). `NODE_OPTIONS=--max-old-space-size=12000` for `tsc`.

**Done (committed):** `scripts/build/species.ts` (`buildSpecies`, async, pure over inputs plus the real Dex; parses every record with the schemas; returns `species`, `formes`, `absences`, `notes`), step `species-formes` in `scripts/pipeline/steps.ts` (outputs `species`, `formes`, `coreAbsences`, `coreNotes`; `species.json`, `formes.json` in OUTPUT_FILES), `tables/forme-kinds.json` (354 non-default formes, generated once, 4 carry `revertsTo`: Eternamax and the 3 Z-A Mega-Z formes), `tables/forme-triggers.json` (64 entries, matches the spec), appearance `sourceIds` added to `AppearanceSchema` (spec 5.4), `tests/schema/schema.test.ts` helper updated. Formes with no `pokemon` row (Arceus, Silvally, Genesect types) take numbers from the pokemon of their exact non-default form row.

**Current build failures (9), fix in order:**
1. `vivillon-poke-ball` entry targets `vivillon/pokeball`, but @pkmn has `Vivillon-Pokeball` as a non-cosmetic species (so it becomes a forme and the appearance is missing). Decision: for each crosswalk `pokemon-form` `appearance` entry whose pair is absent from the owner's appearances and whose `${forme}-${appearance}` is a non-cosmetic @pkmn species, add the appearance (name = suffix, showdown = Dex id) after the cosmetic ones and exclude that species from the formes. `Vivillon-Fancy` stays a forme. Report this spec tension.
2. `oinkologne-f`: fixedGender F fails the species ratio. PokeAPI species data for `oinkologne-female` says gender_rate 0; the species row picked may be wrong (the cached species query has no `is_default`, so `speciesRow` falls back to any row). Check the `oinkologne` rows (the `oinkologne-male` crosswalk map). If PokeAPI truly says 0 or 8, return STOPPED naming the spec 4.5 contradiction, or prefer the row whose forme is the default.
3. `ogerpon`, `terapagos` default formes carry @pkmn `requiredTeraType` with no link: ignore @pkmn trigger fields on a default forme, error only on non-default unlinked formes.
4. `ogerpon-*-tera` (4): no PokeAPI row, so no height. Decision: record the absence and continue (`height` optional in `FormeSchema`, like weight and evYield), 044 adds 4 exceptions entries. Surface it.

**Then:** fix the 4 failing tests in `tests/ids/crosswalk.test.ts` (21-entry assumption); add `tests/build/species.test.ts` (kinds, triggers, revertsTo derivation, appearances and default appearance, absences, Pikachu caps, Vivillon, Alcremie; use small inline rows and the real Dex; add `tests/build` to the `test` script); `tsc`; `bun test`; `git checkout data manifests` if touched; council audit single-mode; report `assets/029-core-entities-report.md` (unslop); timing close; resolution; commit; push; open PR against `wayfinder/pkdex-rebuild-master`.

**Surfaced for 044 or the master:** the weight cross-check against PokeAPI needs `weight` in the pokemon query (not fetched); egg-group cross-check notes are in `coreNotes`; the Z-A megas have no EV yield or base experience (absences listed in `coreAbsences`).

**Read first:** `scripts/build/species.ts`, `scripts/ids/crosswalk.ts` (end).
