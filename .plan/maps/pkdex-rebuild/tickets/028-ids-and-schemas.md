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

Timing: wall 17m, active 16m, user 0s, wait 0s, blocked 0s | setup 31s, implement 10m, audit 4m (3 rounds), gate 45s | tools 116 (9 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 144k | cost $4.19 sonnet-5-5 + $0.03 haiku-5-5

## Answer

IDs, crosswalk and schemas are built on branch `t3/pkdex-rebuild-ids-schemas-4`. `toId`, the crosswalk (12 default appearances, Alcremie's nine cream merges), schemas for every entity with inferred types, JSON Schema export and key-order output, the 5.6 integrity pass, `sourceIds` and the `toId` lint test are in. A paged `pokemonForms` source validates every crosswalk row name. The legacy slug code is deleted.

- `bun test tests/ids tests/schema`: 107 pass. `bun run test`: 251 pass, 1 fail (the `getAllLearnsets - filter by generation` test, ticket 039). `tsc` shows only the baseline errors. The offline build works.
- Known transitional regression: supplement forms matched 1337 to 1262 and learn records 610527 to 606492. The master chose to ship it. 029 core entities owns completing crosswalk `map` entries as it builds the forme set.
- 180 `pokemon-form` default rows have no crosswalk entry (for example `mothim-plant`, `cherrim-overcast`, `arceus-normal`). Surfaced as a decision ticket.
- Council (single mode, Claude seat): round 1 DISAPPROVE 5, round 2 DISAPPROVE 6, round 3 APPROVE 8. Five minor problems declined or rebutted.

Report: [028-ids-and-schemas-report.md](../assets/028-ids-and-schemas-report.md)
