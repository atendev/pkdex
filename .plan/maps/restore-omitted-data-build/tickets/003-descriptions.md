---
type: task
blocked_by: []
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-28T09:18:00Z
---

# Ship game descriptions for moves, abilities and items

## Question

`flavorText` on moves, Shadow moves, abilities and items, PokeAPI first and Bulbapedia for gaps. Return the Master Ball text. Make DLC views fall back to the base game, species included. Update `CONTEXT.md`, `NOTICE`, the README and the redaction docs.

Implements: [How descriptions ship](../../restore-omitted-data/tickets/008-description-records.md). Read their Answers. Do not reopen them.

## Tests

- Identical text appears once with all its version groups; a group is in at most one row.
- A DLC view with no text of its own gives the base game's text.
- The Master Ball has `effect` again, and a made-up redaction entry removes the field it names; a stale entry fails.
- No placeholder, `[VAR]` or "can't be used" text ships.

## Done when

- [ ] Every record a source has text for carries it, and `docs/limitations.md` counts the rest per version group.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-move-ability-item-descriptions`, the `wip:` commit holding this note. No council round run yet.

**Done** (type check passes): records and schema fields; three PokeAPI flavor queries; `scripts/build/descriptions.ts` (merge, drops, DLC rule, redaction); species `flavorText` redaction; `steps.ts` wiring; `scripts/history/bulbapediaText.ts` (extractors, one entry per kind, `gameText`, `titles`); `tables/description-pages.json`, still empty.

**Left, in order**
1. `tdd` tests for `descriptions.ts` and the extractors (ticket Tests).
2. Views (`src/viewEntities.ts`): keep the group's row, else `expansionOf`'s, `[]` otherwise; species DLC views fall back too.
3. Real build (`bun run build`; `.cache/sources` copied from `/home/aten/projects/pkdex`), check the junk filter against real rows, then fill the table from the gaps. Bulbapedia: API only, 5 s apart, UA `pkdex-data-build`. A missing page fails the fetch. Embody Aspect needs `{title, form}`.
4. Fixtures (`fixtures:trim`, three flavor files and the `description-*` extracts), goldens, `api-report`, `docs:schema`.
5. Remove the Master Ball redactions; update `tests/gate/pipeline.test.ts` as ticket 008 says.
6. Docs: `CONTEXT.md`, `NOTICE`, `LICENSE-DATA`, README, `CONTRIBUTING.md`, ADR 0005, `CHANGELOG.md`, TSDoc on `effect`/`shortEffect`/`expansionOf`, a generated `flavor-text-gaps` region in `docs/limitations.md` (`scripts/docs/regions.ts`).
7. Deslop, council, report `assets/003-descriptions-report.md`, Answer.

**Decisions so far** (decided in auto mode): Bulbapedia titles live in a checked-in table; one cache entry per kind.

**Problems/unchecked:** "missing name" rows are not yet filtered. Table names `moveflavortext`, `abilityflavortext`, `itemflavortext` confirmed live. Tests fail now only for want of fixtures and regenerated files (not all checked).

**Read first:** ticket 008 in the decision map, the two new scripts.
