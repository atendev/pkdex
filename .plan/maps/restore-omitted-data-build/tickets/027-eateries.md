---
type: task
blocked_by: [017-one-time-pokemon, 018-wild-places, 026-cooking]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T20:11:19Z
---

# Ship restaurant, café and stall food

## Question

Five files in `data/eateries/` and the eatery lookup, named by ticket 014's rules.

Implements: [How restaurant, café and stall food ships](../../restore-omitted-data/tickets/037-meals-stalls-shape.md). Read their Answers. Do not reopen them.

## Tests

- The build fails unless it finds 19 eateries, 87 dishes, 17 cafés, 126 café rows and 67 Juice Shoppe Berries.
- None of this food is an `Item` or `Shop` record.

## Done when

- [ ] All five files ship with the text check run.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/ship-eateries-auto-mode`, commit `d7588e4b`. No council round yet. Stopped at 259k of 300k context.

**Done:** `scripts/history/bulbapediaEateries.ts` (`Bulbapedia.eateries()`) and `scripts/history/eateryChecksSource.ts`, registered in adapters and sourceTrust. Extraction read 19 eateries, 87 dishes, 17 cafés, 126 café rows, 67 Berries. Type check and tests not run.

**Left, in order** (copy how cooking ships: `git diff 0cc88441..939f8315 --stat`):
1. Schema, `scripts/build/eateries.ts`, step, layout, output checks.
2. `src/records.ts`, `dex.eateries.get(file)`, views, options, API report.
3. Tests, `eateryChecks.json.gz` and `bulbapedia.json.gz` fixtures, manifests, schema docs.
4. `CHANGELOG.md`, `NOTICE`, `LICENSE-DATA`, `docs/limitations.md`, ADR 0005.
5. Deslop, council, report, resolve, PR if the repo uses them.

**Decisions so far** (agent, auto mode):
- Each file is `{versionGroups, ...}`; a view returns it whole or `undefined`, as cooking does.
- Hand-written with page revisions: restaurants, juices, strengths, rules, malasadas, prices. Treasure Eatery (Medali), the cafeteria (`blueberry-academy`) and the Fried Noodle Stand (page title "Kitakami Hall") have no location table: one branch each.
- All cafés and restaurants are `lumiose-city`.
- Serebii fills Lemon Soda, Cinnamon Churro and Grape Shaved Ice levels (all 1). Its Quesadilla has no Teensy Grass, so that level is `no-source`.
- Bulbapedia wins conflicts, recorded in `exceptions/history-conflicts.json` under a new kind `eatery`: powers of Mustard Rice Ball, Alfajores, Klawf al Ajillo, Quesadilla; Café Gallant Sparkling Water 300 (Serebii 250); Sushi High Roller X/Y access.
- "Robstaryu" becomes "Robustaryu". "Dabutante Blend" and "Clamperl Grey Tea" stay (Serebii: Debutante, Gray); list them in limitations.
- Dish text that differs from Serebii is left out and listed (about 9). Match Serebii names "Fizzy-Pop Ice Cream" and "Candy Rawst Berries".
- Daily bonus and bean rewards are confirmed by item pages: both Alola version groups.

**Read first:** the two new files, decision tickets 037 and 014, `scripts/build/cooking.ts`. `node_modules` links to the main checkout; `.cache/sources` here holds the fetched pages.
