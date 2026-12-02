---
type: task
blocked_by: [029-core-entities]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T10:00:00Z
assets: []
---

# Implement types, natures and the core entity checks

## Question

Split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 4, 6.1 to 6.3, 12.4, 12.7 (golden fixtures). 029's branch holds the crosswalk entries, `resolveFormRow`, the `types` and `natures` PokeAPI sources, and a `## Handoff` section describing what remains. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Rewrite the `types` and `natures` steps (type chart, natures with stat effects, the two type drops) and register them in the graph. Write the absent-field exceptions file and the checks module for species, formes, types and natures, including the 040 count assertions (1,343 default rows: 1,236 exact, 14 entry, 93 inherited; 236 non-default: 120 exact, 64 entry, 52 drops) wired into `stubValidate`. Add golden records for each of these entities (a Gen 1 species, a mega, a regional form, a gender-fixed species) and unit tests.

Done: types and natures build from the cache and pass their schemas, the checks run in the stub gate, golden records and tests exist, `bun test` and `tsc` (heap 12000) are green.

## Carried over from 029, 041 and 042

Add these when implementing, they were surfaced by the merged tickets:

- Exceptions entries for 53 `evYield`/`baseExperience` absences (49 Z-A megas, 4 Ogerpon Tera), 4 `height` (Ogerpon Tera) and `weight` on Eternatus-Eternamax. Gmax weight is excused by a validator rule.
- `exceptions/forme-fixed-gender.json` (Oinkologne-F, PokeAPI gender_rate 0 contradicts spec 4.5): `build.ts` loads its own copy of the exception set, so share one set with the checks module to avoid a false stale-entry report.
- The weight cross-check against PokeAPI needs `weight` in the pokemon query, which is not fetched yet.
- Three egg-group cross-check notes sit in `coreNotes` as report-only.
- Wire the item checks of 042 and the move and ability checks of 041 into the stub gate if they are not already, and decide whether the gate flags Nihil Light's missing `effect` and `shortEffect`.
- `tagStep` in `scripts/pipeline/steps.ts` still reads the removed `bag.itemsBase` key; tidy it (ticket 043 owns tags).


## Handoff

Branch `t3/types-natures-and-checks` (worktree t3-2daf2950). Last audit round: 0 (no council run yet). Source cache is in `.cache/sources` (merged from other worktrees plus fresh online fetches of types, natures and the `weight` column), so `--offline` builds work. Check a full build with `bun run build --offline --out /tmp/o/data --manifests /tmp/o/man`; it passes with 0 stale exceptions and 9 report findings.

Done (committed as wip):
- `scripts/build/types.ts` and `natures.ts` rewritten (19 types incl. Stellar, `damageTaken` multipliers 0/0.5/1/2 over the 18 attacking types, `introducedIn` from PokeAPI `generation_id`; 25 natures from PokeAPI with @pkmn disagreement as an error, neutral natures ship no stats). Registered in `steps.ts` with inputs `rawTypes`/`rawNatures`.
- `sources.ts`: `TYPE_SELECTION` adds `generation_id`, `NATURE_SELECTION` fixed with aliases (`StatByIncreasedStatId`, `stat`), species query adds `weight`. `rawTypes.ts` updated.
- `scripts/build/species.ts`: `formResolution` counts (inherited drops count as inherited), weight cross-check notes, `formeOrder` deduplicated (Zygarde and Minior repeats).
- `scripts/checks/core.ts` (`checkCore`) wired into `stubValidate`: absent-field exceptions, 040 counts, species/forme integrity, fixed-gender via shared exception set, types, natures, notes and missing move/ability effect text as report-only (Nihil Light decision: report, not error).
- `exceptions.ts` session memo (`beginExceptionSession`) so steps and the gate share one set; no false stale entries.
- `exceptions/absent-fields.json` +111 entries (53 formes x evYield/baseExperience, 4 height, Eternatus-Eternamax weight).
- `tagStep` no longer reads `itemsBase`.

Left, in order:
1. Fixtures/golden: the last python step failed (cache page key for types/natures rows differs; inspect `.cache/sources/pokeapi/types-page-*.json` body shape). Create `tests/fixtures/sources/pokeapi-types-natures.json` (raw rows) and golden files `tests/golden/{species,formes,types,natures}.json` from `/tmp/o/data` (rebuild if /tmp is gone): bulbasaur, charizard, meowth, oinkologne; formes bulbasaur, charizard-mega-x, meowth-alola, oinkologne, oinkologne-f; types fire, steel, stellar; natures adamant, hardy, modest.
2. `scripts/checks/golden.ts` `checkGolden` and a `goldenDir` param on `stubValidate` (pass `join(env.root,'tests/golden')`), error when a golden record differs; only when `species` and `formes` data exist.
3. Unit tests `tests/transform/core.test.ts`: types and natures from the fixture (19/25, introducedIn, neutral natures, broken row errors), `checkCore` with one broken input per error check, `checkGolden`, golden files parse through schemas; add exception-session test. Keep `bun test` and `tsc` (heap 12000) green; both were green before the checks wiring plus tests (291 pass).
4. Delete old `tests/cases/types.ts`/`natures.ts` only if unused (runner.test.ts still imports them; leave).
5. Council audit (`single-mode`), decision report to `.plan/maps/pkdex-rebuild/assets/044-types-natures-and-checks-report.md`, unslop, Timing close, resolution in ticket (delete this section), commit, push, PR against `wayfinder/pkdex-rebuild-master`.

Surfaced so far: none. Read first: `scripts/checks/core.ts`, `scripts/pipeline/build.ts` (`stubValidate`), `scripts/build/types.ts`.
