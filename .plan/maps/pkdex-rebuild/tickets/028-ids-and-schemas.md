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

Branch `t3/pkdex-rebuild-ids-schemas`, tag `wfm-pkdex-rebuild-028-1796188013`, no audit round run yet (next is round 1). Setup in a fresh worktree: copy `.cache/sources` from `/home/aten/.t3/worktrees/pkdex/t3-b4445f8f/.cache/sources`, run `bun install`, `NODE_OPTIONS=--max-old-space-size=12000` for tsc. Baseline tsc errors (EggGroup, bun:test types) belong to ticket 039.

Done (committed as `wip:`):
- `scripts/ids/toId.ts`, `crosswalk.ts` (zod entries, `buildCrosswalk`, `resolveRow`, `checkCrosswalk`), `sourceIds.ts`, `integrity.ts` (`checkIntegrity`, spec 5.6).
- `scripts/schema/*` zod schemas for every entity plus `ENTITY_SCHEMAS` and `toJsonSchemas()` in `index.ts`. zod is a devDependency.
- `crosswalk/crosswalk.json`: 12 appearance entries, 9 Alcremie merges (row names follow the spec pattern, unchecked against real PokeAPI rows, since the cache has no pokemon-form rows).
- Legacy slug code deleted: `scripts/utils/slugify.ts` removed, build files moved to `toId`, `supplement.ts` matches PokeAPI rows by exact name now, `toSlug` in `bulbapedia.ts` inlined.
- Tests: `tests/ids/toId.test.ts`, `tests/ids/crosswalk.test.ts`, fixtures in `tests/fixtures/sources/` (pass).

Left, in order:
1. `tests/schema/schema.test.ts`: key-order output, JSON Schema export (`toJsonSchemas`), valid and invalid sample per entity, default-appearance rules, spin bounds.
2. `tests/ids/integrity.test.ts`: reports every failure at once.
3. `tests/ids/toIdLint.test.ts` (spec 12.7 suite 5): scan `scripts/` and `src/` outside `scripts/ids/toId.ts` for string-built IDs (`toLowerCase` plus `replace` to `-`) and the eight banned legacy names. `scripts/utils/bulbapedia.ts` will need a look.
4. Add `tests/ids tests/schema` to the `test` script in `package.json`. Run `bun run test`, `tsc`, and `bun run build --offline` if cheap.
5. Check CONTEXT.md "Identity" needs no term change.
6. Council audit single-mode (Claude seat only), fix rounds up to five, decision report to `assets/028-ids-and-schemas-report.md` (unslop), commit, push, record resolution and Timing close, DONE.

Files to read first: `scripts/ids/crosswalk.ts`, `scripts/schema/index.ts`, `.plan/maps/pkdex-rebuild/spec.md` sections 5 and 12.5.
