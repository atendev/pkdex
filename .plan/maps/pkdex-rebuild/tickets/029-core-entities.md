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

Done: species, formes, types and natures builds from the cache, passes its schema and the section 4/6 invariants, and golden records exist for each entity type. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Handoff

Branch `t3/rebuild-core-entities`, SHA in the `wip: 029 handoff` commit. Audit round 0 (council not yet run). Tag `wfm-pkdex-rebuild-029-1796188013`. First thread hit 130k reading, little code written.

**Setup (worktree):** `.cache/sources` copied from `t3-b4445f8f` plus `pokemonForms-*` from `t3-6998498a`; `bun install` done. Use `--offline` after the fetch below. `NODE_OPTIONS=--max-old-space-size=12000` for `tsc`. Restore `data/` and `manifests/` with `git checkout` after test builds.

**Done (wip commit):** `scripts/pipeline/sources.ts` species query now has `id, is_default, gender_rate, pokemoncolor, pokemonshape, pokemonitems{rarity,item,version}`, no flavor text; new paged sources `types` (name) and `natures` (name, statByIncreasedStatId, statByDecreasedStatId); `pokemonForms` has `pokemon_id`; `rawTypes.ts` types added; seeds `rawTypes`, `rawNatures` in `steps.ts`; flavor text removed from legacy `supplement.ts`. New species pages are in the cache (network works, GraphQL at graphql.pokeapi.co/v1beta2). `types` and `natures` are not fetched yet: run a build once with a step that uses them (online), then `--offline`.

**Decisions made:**
- New outputs `species` and `formes` (`species.json`, `formes.json`) and rewritten `types`, `natures` in the new schema (`scripts/schema/`). Legacy `pokemon`/`pokemon-supplement`/`pokemon-tags`/`sprites`/learnset chain stays untouched (tickets 030, 032, 043 own it). Committed `data/` stays old-shape so `tests/runner.test.ts` (reads `@pkdex`) stays green.
- Validation is a stub (034 owns the gate). Add a `checkCoreEntities` module (schema parse, spec 4/6 invariants, `checkIntegrity` parts, crosswalk check incl. 040 counts, absent-field exceptions) and call it from `stubValidate` in `scripts/pipeline/build.ts`.
- Steps load the crosswalk themselves from `crosswalk/crosswalk.json`. Exceptions go in `exceptions/absent-fields.json` (key `forme/<id>/<field>`, 49 Z-A megas × evYield, baseExperience; `eternatus-eternamax` weight).
- Forme kind table (keyed by @pkmn forme name, no substring rules, `eternatus-eternamax` revert target listed) and trigger table (64 entries, spec 6.3) go in checked-in JSON under `tables/`. Generate the kind table once from @pkmn flags, review, commit; build errors on a missing or stale key.

**Left, in order:**
1. `resolveFormRow` wrapper in `scripts/ids/crosswalk.ts` (exact, entry, inherit via `pokemon_id`, consistency check). Crosswalk entries: 80 `pokemon` rows + 7 `minior-<colour>` (target `minior`) + 54 `pokemon-form` (see assets 040 report and partition lists; `.plan/.../040-scripts/partition.ts`), `egg-group` maps (water1→water-1, water2, water3, ground→field, plant→grass, humanshape→human-like, indeterminate→amorphous, no-eggs→undiscovered), `type` drops `unknown`, `shadow`. Find unresolved `pokemon`/`pokemon-species` rows by script; assert 040 counts (1343 default: 1236 exact, 14 entry, 93 inherited; 236 non-default: 120/64/52).
2. `scripts/build/species.ts`: Species (6.2: category from genus, catchRate, baseFriendship, growthRate, eggGroups, hatchCycles=`hatch_counter`, genderRatio from `gender_rate` (-1 genderless), color, shape, formes in `formeOrder`; no tags) and Forme (6.3 incl. appearances with default first, `events`, `heldItems`, triggers, kind, region, revertsTo derivation, `fixedMaxHp`, `fixedGender`, availability, no `learnsetFrom`/`sprites`/tags). Drop flavorText, habitat, spriteNum, evolutionChain. Species `name`/`sourceIds`/`introducedIn` per 6.1.
3. Rewrite `types.ts` (damageTaken chart), `natures.ts` (`increased`/`decreased` from PokeAPI, stat ids `atk` etc., neutral natures omit both). Register steps `species`, `formes`, `types`, `natures` in `steps.ts` and `OUTPUT_FILES`.
4. Exceptions file, checks module, tests (fixtures, crosswalk, `bun test`), golden records `tests/golden/*.json` per entity type, `tsc`, then audit.
5. Decision report to `.plan/maps/pkdex-rebuild/assets/029-core-entities-report.md` (unslop), commit, push, DONE.

**Read first:** `scripts/schema/species.ts`, `scripts/ids/crosswalk.ts`, `scripts/build/pokemon.ts` (old), spec 6.2/6.3/4.4/5.3/5.5, assets 040 report and partition.
