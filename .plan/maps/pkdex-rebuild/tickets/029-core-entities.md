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

Branch `t3/rebuild-core-entities-029`, tip is the `wip: 029 crosswalk entries` commit. Audit round 0 (council not run). Tag `wfm-pkdex-rebuild-029-1796188013`. Thread 2 stopped at 122k after only the crosswalk step. **Split suggestion if the next thread also runs short: (A) species and forme builders, (B) types, natures, checks module, tests, golden records.**

**Setup (worktree):** `.cache/sources` is gitignored: copy it from `/home/aten/.t3/worktrees/pkdex/t3-9b34ad67/.cache/sources` (it has the new species pages and `pokemonForms`), then run `bun run build` once online so only `types` and `natures` are fetched, then `--offline`. `bun install` first. `NODE_OPTIONS=--max-old-space-size=12000` for `tsc`. `git checkout data manifests` after test builds. Never `cd` into `.plan`; the shell keeps the directory.

**Done:** thread 1 (sources.ts species/types/natures queries, rawTypes, seeds). Thread 2: `crosswalk/crosswalk.json` +153 entries (72 `pokemon` maps, 8 ride-build + 6 Minior meteor + 2 Zygarde Power Construct `pokemon` drops, 1 Minior `merge` of the seven `minior-<colour>` rows, 54 `pokemon-form` entries, 8 `egg-group` maps, 2 `type` drops). All 95 unresolved `pokemon` rows are covered. `minior-red-meteor` maps to `minior-meteor`, `maushold-family-of-four` to `maushold-four` (@pkmn's base Maushold is Three). `scripts/ids/crosswalk.ts` has `resolveFormRow` (exact forme, exact appearance via `KnownAppearances`, entry, inherit), `checkFormConsistency` and `via:'inherit'`/`from`.

**Known failing:** 4 tests in `tests/ids/crosswalk.test.ts` assume the old 21-entry crosswalk (entry count, stale-entry check on fixture rows, vivillon-poke-ball). Update them; they are not bugs in the data.

**Decisions made:** as thread 1 (new `species`/`formes` outputs, legacy `pokemon` chain untouched, `checkCoreEntities` module called from `stubValidate`, exceptions in `exceptions/absent-fields.json`, kind table and trigger table as JSON under `tables/`, steps load the crosswalk themselves).

**Left, in order:** (2) `scripts/build/species.ts`, species and forme records (spec 6.2/6.3, appearances, events, heldItems, triggers, kind, revertsTo). (3) rewrite `types.ts`, `natures.ts`; register steps and `OUTPUT_FILES`. (4) exceptions file, checks module (assert 040 counts: 1343 default 1236/14/93, 236 non-default 120/64/52), fix crosswalk tests, golden records, `tsc`, council audit (single-mode). (5) decision report `assets/029-core-entities-report.md` (unslop), commit, push, DONE.

**Read first:** `scripts/schema/species.ts`, `scripts/ids/crosswalk.ts` (end of file), spec 6.2/6.3/4.4.
