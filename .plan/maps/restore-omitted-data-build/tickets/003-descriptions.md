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

Branch `t3/ship-move-ability-item-descriptions-2`, the `wip:` commit holding this note. No council round run yet.

**Done:** build step, views (`src/viewEntities.ts`), tests, real build, `tables/description-pages.json` filled, fixtures, goldens, `api-report`, `docs:schema`, Master Ball redactions removed. Type check, `bun test tests` (1793 pass; real-build tests skip with no `data/`) and `docs:check` pass.

**Left, in order**
1. Docs: `CONTEXT.md`, `NOTICE`, `LICENSE-DATA`, README, `CONTRIBUTING.md`, ADR 0005, `CHANGELOG.md`, TSDoc on `effect`/`shortEffect`/`expansionOf` (then `api-report`, `docs:schema`), a generated `flavor-text-gaps` region in `docs/limitations.md` (`scripts/docs/regions.ts`, ticket 008's list). Add a view test for the DLC rule in `tests/client/view.test.ts`.
2. Deslop, council, report `assets/003-descriptions-report.md`, Answer.

**Gap counts from the real build** (present, no text): moves Champions 41, BDSP 33, SV 5 each group, Sun/Moon 6, Gen 1 165; abilities none; items Champions 1613, SV 545, SwSh 325, Gen 2 ~68. No text at all: five Torque moves, 441 items (300 crystals, 129 machines, 12 others).

**Decisions so far** (decided in auto mode): Bulbapedia titles live in a checked-in table, only pages that fill a gap; texts marked `{{sup}}` split by game; pages with broken markup (some Mega Stones, Leaf Letter, Dragon Cheer, Solid Rock) stay out as gaps; "causes to appear" (missing name) is dropped.

**Problems/unchecked:** `manifests/` deliberately not committed: the copied `.cache/sources` is partly stale or trimmed (sprites, pret, almars), so it would roll pins back. So the committed manifests lack the new queries and pages. `bulbapedia.json.gz` got only the `description-*` extracts.

**Read first:** ticket 008 in the decision map, `scripts/build/descriptions.ts`.
