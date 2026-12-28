---
type: grilling
blocked_by: [038-cafe-buffet-rewards]
claimed_by: wfm-1798404363
assets: [../assets/039-cafe-buffet-rewards-shape-report.md]
claimed_at: 2026-12-28T06:01:42Z
---

# How Battle Café, Battle Buffet and Food Court rewards ship

## Question

What shape does the reward data found by [ticket 038](./038-cafe-buffet-rewards.md) take?

## Done when

- [x] Record shapes chosen

## Answer

Everything [ticket 038](./038-cafe-buffet-rewards.md) found ships as three more files in `data/eateries/`, the folder of [ticket 037](./037-meals-stalls-shape.md), outside the default import and read through the same lookup. Decided in auto mode on 2026-12-28 by the grilling stand-in, or (agent) while writing up. Options and audit: [report](../assets/039-cafe-buffet-rewards-shape-report.md). "Eatery" and "Dish" are widened in `CONTEXT.md`.

- Everything is `bulbapedia`. As in ticket 037, `name` is an official name, `text` is game text, ID words are pkdex's own, prices are Pokédollars and `location` is a pkdex location ID.
- **Each random choice has an `odds` marker beside it** (decided in auto mode): `{"missing": "no-source", "note": "random, odds unknown"}`. The note never says the odds are equal.
- **No trainer teams here** (decided in auto mode). They are [ticket 019](./019-trainer-records.md)'s records. See [Trainers](#trainers).

### `battle-cafe.json` (decided in auto mode)

For `sword-shield`. `{versionGroups, locations: ["motostoke", "hammerlocke", "wyndon"], winsPerDay: 1, retryAfterLoss: true, rewards: [{item, locations?}], odds}`

- `winsPerDay` counts for each café on its own. A win gives one item from `rewards`.
- 23 rewards. A row without `locations` holds in all three towns. Only four rows have it:

| Item | `locations` |
| --- | --- |
| `exp-candy-xs` | Motostoke |
| `exp-candy-s` | Motostoke, Hammerlocke |
| `exp-candy-m` | Hammerlocke, Wyndon |
| `exp-candy-l` | Wyndon |

- **Two conflicts with Serebii** go in `exceptions/history-conflicts.json`, and Bulbapedia wins both. Serebii adds Exp. Candy M in Motostoke and Exp. Candy XL in Wyndon. Bulbapedia's Exp. Candy page says XL comes only from 5-star raids. Serebii's shorter lists are omissions, not conflicts, and get one line in `docs/limitations.md`. This replaces ticket 038's plan to put the differences there.

### `battle-buffet.json` (decided in auto mode)

For `sun-moon` and `ultra-sun-ultra-moon`, at `hauoli-city-shopping-district`.

| Field | Value |
| --- | --- |
| `versionGroups`, `location` | `["sun-moon", "ultra-sun-ultra-moon"]` and `hauoli-city-shopping-district` |
| `fee`, `turns` | 1,200 and 10. `turns` is the total of battle turns for the meal |
| `mealsPerDay` | `[{versionGroups: ["sun-moon"], count: 1}, {versionGroups: ["ultra-sun-ultra-moon"], count: null}]`. `null` means no limit |
| `itemsPerDay` | 1, in both groups |
| `covers` (3) | `{id, multiplier, depletion: {servings, everyTurns}}`: `gold` 3, `{2, 1}`; `silver` 2, `{1, 1}`; `bronze` 1, `{1, 2}` |
| `dishes` (9) | `{id, name, cover}`. Gold: `chansey-omelette`, `take-down-steak`, `miltank-cheese-pizza`. Silver: `hoenn-ramen`, `whirlpool-sushi`, `vanillite-parfait`. Bronze: `tamato-pasta`, `eggant-in-chili-sauce`, `rindo-salad` |
| `servings` (5) | `{count, text?}`, the line the game shows for 1 to 5 servings left |
| `line` | `startingDishes` 4, `startingServings` `{min: 1, max: 5, odds}`, `newDishServings` 5, `takenPlaceRefills` `"after-next-dish-taken"`, `emptyDishRefills` `"at-once"`, `depletionOrder` `"left-to-right"`, `queueFixedAt` `"payment"`, `hintWhenNextCoverIs` `"gold"`, `dishOdds` (the marker), `trainerPerDish` `{pick: "random", when: "dish-appears", odds}` |
| `rewards` (4) | `{minScore, item, text?, queenText?}`: 50 `max-revive`, 35 `hp-up`, 25 `big-mushroom`, 0 `honey` |
| `queen` | `{condition: {champion: true, mealsEaten: 5}, fee: 0, givesItem: false, winScore: 50, leavesWhenBeaten: true}` |

- The score is the sum of servings times the cover's `multiplier`. The docs say so, and no calculator ships.
- `depletionOrder` means a dish is worked out in full, its replacements included, before the next one to its right.
- **Dish names are not proven official**, because the page uses its own capitals. `name` ships only when a second source confirms it. Until then it is a `no-source` marker with the page's spelling in its `note`.

### `mauville-food-court.json` (decided in auto mode)

For `omega-ruby-alpha-sapphire`, at `mauville-city`, since the court has no location ID. `{versionGroups, location, timesPerDay: 1, healsAfterBattle: true, meals: [{id, name, price, turns, trainers, battleType, condition?, rewards: {exactTurns, allTrainersBeaten}}]}`

| `id` | `price` | `turns` | `trainers` | `battleType` | `condition` | `exactTurns` | `allTrainersBeaten` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `village-sub-combo` | 1,000 | 5 | 5 | `single` | none | 1 `nugget` | one of the `figy`, `wiki`, `mago`, `aguav` and `iapapa` Berries |
| `magnemite-croquette` | 5,000 | 6 | 6 | `double` | `{badge: "rain"}` | 1 `pearl-string` | 1 `metal-powder` |
| `mauville-ramen-bowl` | 10,000 | 8 | 8 | `triple` | `{story: "delta-episode"}` | 2 `big-nugget` | 1 `deep-sea-tooth` in Omega Ruby, 1 `deep-sea-scale` in Alpha Sapphire |

- `timesPerDay` counts for each meal on its own.
- Each reward is a list of `{item, count, games?}` or `{oneOf: [items], count, odds}`. The Berry row is the only `oneOf`. Tooth and Scale carry `games`: `["omega-ruby"]` and `["alpha-sapphire"]`.
- `exactTurns` is earned by finishing in exactly `turns` turns. `allTrainersBeaten` needs that and every trainer beaten, which means one turn each. The player then gets both.
- **Conditions.** `{badge: "rain"}` names the badge, because the page does and gives no count, so ticket 012's `{badges: n}` does not fit. `{story: "delta-episode"}` means the episode is completed. `badge`, `story` and the Buffet's `mealsEaten` are new keys; `champion` is ticket 037's. All four are keys of the eatery files, not `when` keys of ticket 019's trainer teams. The docs add that a player who has not entered the court since the Rain Badge must enter once before the Ramen Bowl opens.

### Trainers

The build of ticket 019's records must read the pages Battle Café, Battle Buffet and Mauville Food Court. Their battles carry `facility` `battle-cafe`, `battle-buffet` or `mauville-food-court`, and `location` as well. The docs of these three files point there. The Buffet's trainer for a dish is picked at random from those records when the dish appears, which `trainerPerDish` states. Whether ticket 019's 620 KiB counted these pages was not checked.

### Build conditions

- The build fails unless it finds 23 Café rewards and 21 per town, 9 dishes, 3 covers, 5 serving lines, 4 reward tiers and 3 meals.
- Check the 5 serving lines, the 8 satisfaction lines, the 9 dish names and the 3 meal names against a second source. Serebii may check text but never supply it. A line that fails loses only its `text` or `queenText`: the row and its numbers still ship, and the line is listed. A name that fails becomes the marker described above.
- Size: about 1.5 kB compressed (estimate): ticket 038's 0.9 kB plus the text and the line rules.

### Gaps for `docs/limitations.md`

The odds of Café items, the Food Court Berry, the Buffet's dishes, its starting servings and the trainer at each dish; Buffet score tiers that rest on Bulbapedia alone; Serebii's shorter Café lists; and any text or name no second source confirms.

### Not shipped

Where in a town a café stands, the wiki's own prose, and the anime's Battle Cafés.
