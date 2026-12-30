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

Branch `t3/ship-cooking-data-auto-mode-2`, code in the `wip:` commit before this note. Auto mode. No council round yet. No user answers or open problems.

Done: sandwiches, curries and donuts ship (`build/cooking.ts`, step, layout, schema, `dex.cooking` and views, donut Berry check, fixtures, docs, tests). Full test run had one failure, then fixed and that file rerun. Typecheck and `docs:check` pass.

Left, in order:
1. `poffins`, `pokeblocks`, `poke-puffs`, `aprijuice`, `poke-beans`: extend `buildCooking`, `CookingSchema`, `records.ts`, `COOKING_FOODS`, docs, CHANGELOG, NOTICE, LICENSE-DATA, ADR 0005, limitations. pret differences (gold Pokéblock, Poffin floor) go in `exceptions/history-conflicts.json`.
2. Serebii curry experience by rating and level, before keeping it listed as a gap.
3. Measure sizes, then deslop and council.

Decisions:
- Donut power and kind texts, and Aprijuice messages, have no second source: leave out and list.
- Smoothness floor and four-negatives: Platinum only unless pokediamond is read.
- pokeblock NPC table ships unless a test reproduces it.
- Curry gift `locations` are place names; a row without them holds in most places. `golden` differs only from stale cached sources: don't rewrite it.
- Hyper Berries are no items, so their donut values don't ship: surface a ticket.

Running: `bun run build` fails on those goldens; use `bun run golden --write --allow-shrink`, read `.cache/golden/data`, then `git checkout tests/golden manifests`. Keep the `cookingChecks` entry in `manifests/source-manifest.json`. `compile` needs `data/` copied there. `.cache` is filled in this worktree (`t3-55250dc6-9affc3257f9b4d13`). Full tests take 11 minutes.

Read first: ticket 027's Answer, `build/cooking.ts`.
