---
type: task
blocked_by: [002-loading-and-limits, 005-contests-berries, 007-missing-items]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T17:16:48Z
---

# Ship cooking data

## Question

`data/cooking/` and `dex.cooking`, with the pret corrections, and the shared second-source text check that later tickets reuse.

Implements: [How cooking data and the missing Z-A items ship](../../restore-omitted-data/tickets/027-cooking-data-shape.md). Read their Answers. Do not reopen them.

## Tests

- The third donut star is 350; PKHeX's donut Berry table is a build check.
- Each Serebii chance row adds to 100, give or take rounding.
- Text that fails the second source is left out and listed.

## Done when

- [ ] Every food file in ticket 027 ships and its build conditions hold.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-cooking-data-auto-mode`, code at `4375c2b8`. Auto mode. No council round yet. No user answers or open problems.

Done: `build/lib/secondSource.ts` (shared check); `history/wikiTable.ts`; `history/bulbapediaCooking.ts` (151 recipes, 59 ingredients, 151 curries, 281 powers); `history/cookingChecksSource.ts` (Serebii texts, donut budgets, PKHeX's 66 donut Berries; cached in `.cache/sources`, registered in adapters); `schema/cooking.ts` and `records.ts` types for sandwiches, curries, donuts. Typecheck passes. `bun test` fails until fixtures hold the four new pages and `cookingChecks`.

Left, in order:
1. `scripts/build/cooking.ts`, step, `OUTPUT_FILES`/layout (`data/cooking/{food}.json`), `ENTITY_SCHEMAS`, `stepData`.
2. PKHeX donut check: item number maps via `tables/za-textport-items.json`; differences go in `history-conflicts.json`.
3. Curry portions and gifts extractors (`{{Pokeli|222G|`; "Item gifts" section).
4. Poffins, Pokéblocks, Poké Puffs, Aprijuice, Poké Beans (types, schema, constants).
5. `dex.cooking.get(food)`, views, read-on-first-call test, fixtures, docs, CHANGELOG, NOTICE, LICENSE-DATA, ADR 0005, limitations.
6. Full build (copy `.cache` from the main checkout if absent), manifests restored as earlier tickets did.

Decisions:
- Donut Flavor Power and kind texts and Aprijuice messages have no second source (Serebii has its own wording): leave out and list.
- Diamond/Pearl pret floor and four-negatives: pokediamond unread, so ship Platinum only unless checked.
- Still to check: Serebii for curry experience by rating and level; pokeblock NPC table (ship it unless a test reproduces it).

Read first: ticket 027's Answer, `assets/027-cooking-data-shape-report.md`, `build/statRules.ts`.
