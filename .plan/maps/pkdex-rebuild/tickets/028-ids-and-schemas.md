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
