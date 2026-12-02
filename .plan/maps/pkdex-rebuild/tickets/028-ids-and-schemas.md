---
type: task
blocked_by: [027-pipeline-core]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T06:05:00Z
assets: []
---

# Implement IDs, crosswalk and schemas

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 5, 6.1, 12.5, 19.3 (rows on 006/023/026). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement `toId` (section 5.1 cases), the checked-in crosswalk resource (map, appearance, merge, split, drop; merge targets may be an ID or a (forme, appearance) pair), the 12 default-appearance entries and Alcremie's nine cream merges, the entity runtime schemas with TS types inferred from them (key-order output, JSON Schema export), referential-integrity checking (5.6), `sourceIds`, and the `toId` lint test. Delete the legacy slug code listed in section 17 (`slugify`, `deSlugify`, `toSlug`, `showdownSlugify`, `SHOWDOWN_SLUG_OVERRIDES`, `DEFAULT_FORM_SUFFIXES`, `POKEAPI_SLUG_MAP`, `normalizeSlug`) as callers migrate.

Done: schemas for every entity exist, `toId` and crosswalk have unit tests against `tests/fixtures/sources/` fixtures, the lint test passes, no legacy slug code remains. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Handoff

Branch `t3/pkdex-rebuild-ids-schemas-2` (from `t3/pkdex-rebuild-ids-schemas` e22a4d7), tag `wfm-pkdex-rebuild-028-1796188013`. Setup in a fresh worktree: copy `.cache/sources` from `/home/aten/.t3/worktrees/pkdex/t3-b4445f8f/.cache/sources`, `bun install`, `NODE_OPTIONS=--max-old-space-size=12000` for tsc. Baseline tsc errors (2 EggGroup, bun:test types) and the failing `learnsets > getAllLearnsets - filter by generation` test belong to ticket 039.

Done (committed): all code and tests. `bun test tests/ids tests/schema` 107 pass, `bun run test` only the 039 failure, `bun run build --offline` works. Added a paged `pokemonForms` source (`scripts/pipeline/sources.ts`, `rawTypes.ts`, `steps.ts`), fetched once (1579 rows = count). All 21 crosswalk row names exist in it; fixture `tests/fixtures/sources/pokemon-form-rows.json` plus a test assert it. Package `test` script now includes `tests/ids tests/schema`. CONTEXT.md needs no change.

Audit: single-mode (Claude seat, haiku). Round 1 DISAPPROVE 5, round 2 DISAPPROVE 6. Problems 4 to 7 of round 1 rebutted or declined (Hidden Power test is right, typed HPs share id `hiddenpower`; Gen cap and pokedex name nits declined as minor). Last round used: 2. One blocking problem left: deleting `POKEAPI_SLUG_MAP`/`DEFAULT_FORM_SUFFIXES` regressed the interim build. Measured against master offline: supplement forms matched 1337 to 1262 (unmatched 14 to 89), learnset supplement matched 610527 to 606492 (unmatched 55283 to 59318). The seat wants either a minimal crosswalk entry set that holds the counts, or an explicit decision to ship the regression.

Left, in order:
1. Add `pokemon`-resource `map` entries to `crosswalk/crosswalk.json` for the old map names (see `git show wayfinder/pkdex-rebuild-master:scripts/build/supplement.ts`, lines 26 to 75) and wire `loadCrosswalk`/`resolveRow` into `scripts/build/supplement.ts` (forms match and `mergeLearnsetSupplement`). No suffix stripping (spec 5.7 bans it): the old `-normal`, `-altered` style rows need `map` entries too. Target: counts at or above the master numbers. If that exceeds scope, surface it instead and say so in the report.
2. Run tests, tsc, offline build. Commit.
3. Council round 3 (single-mode), brief carries rounds 1 and 2 ledger above. Rounds up to five total.
4. Write `assets/028-ids-and-schemas-report.md` (unslop), Timing close, delete this section, commit, push, return DONE.

Surface: ticket 029 should know pokemon-form rows without an entry (180, e.g. `mothim-plant`, `cherrim-overcast`, `arceus-normal` default rows outside the 12) need a rule for the closed `pokemon-form` check.
