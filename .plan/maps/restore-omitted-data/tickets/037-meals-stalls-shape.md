---
type: grilling
blocked_by: [035-meals-stalls-data]
claimed_by: wfm-1798404363
assets: [../assets/037-meals-stalls-shape-report.md]
claimed_at: 2026-12-28T03:55:23Z
---

# How restaurant, cafe and stall food ships

## Question

What shape does the food data found by [ticket 035](./035-meals-stalls-data.md) take?

## Done when

- [ ] Record shapes chosen

## Draft answer

Everything [ticket 035](./035-meals-stalls-data.md) found ships as five files in a new folder, `data/eateries/`, outside the default import, and so do the X and Y restaurant rules that ticket missed. Decided in auto mode on 2026-12-27 by the grilling stand-in, or (agent) while writing up. Options and audit: [report](../assets/037-meals-stalls-shape-report.md). "Eatery" and "dish" are new terms in `CONTEXT.md`.

- **None of this food is an `Item` or `Shop` record** (decided in auto mode). It is used up on the spot and never enters the bag, and `Shop.stock` needs an item. Big Malasada is an item, so it stays a `Shop` row ([ticket 012](./012-places-encounters-prices.md)).
- Everything is `bulbapedia` unless a row says otherwise. As in [ticket 027](./027-cooking-data-shape.md), `name` is an official name, `text` is game text, and ID words are pkdex's own. Prices are Pokédollars unless `currency` says otherwise.
- `location` is a pkdex location ID. Where a place has none, such as a Lumiose sector, the build uses the ID of the city around it.

### `paldea-meals.json` (decided in auto mode)

`eateries`: `{id, name, versionGroups, currency, branches: [{location, count}], dishes: [{id, name, price, mealPowers: [{power, type?, level}], text, locations?}]}`

`{id: "mustard-rice-ball", name: "Mustard Rice Ball", price: 750, mealPowers: [{power: "exp-point", type: "rock", level: 1}, ...], text: "..."}`

- 19 eateries and 87 dishes. Each dish is sold by one chain only, so it sits inside it. Without `locations`, every branch sells it. `power` uses the IDs of `cooking/sandwiches.json`, which also holds what each power does.
- **Sushi High Roller has two menus**, the only chain that does: Levincia and Medali sell the four ordinary sushi sets and Miso Soup, and Montenevera sells the four exclusive sets and Consommé. Its ten dishes carry `locations`: `["levincia", "medali"]` or `["montenevera"]`. The build fails if a page has a dish heading per town and its dishes have no `locations`, or if a dish names a town without a branch.
- `type: "all"` is a special value and not a type ID. The four Blueberry Academy dishes use it. Egg Power has no `type`.
- `currency` is `pokedollar`, or `blueberry-point` for the Blueberry Academy Cafeteria.
- `versionGroups` is `scarlet-violet`, `the-teal-mask` for the four Kitakami stands (candy fruit, shaved ice, ice cream, fried noodles) and `the-indigo-disk` for the cafeteria.
- `branches` counts the page's rows per town, with "(×2)" as 2 and "(×3)" as 3. The page's words for the spot are not taken.
- **Four levels are missing on the page:** Lemon Soda (Exp. Point, Water), Quesadilla (Teensy, Grass), Grape Shaved Ice (Raid, Psychic) and Cinnamon Churro (Teensy, Grass). The build looks for them on Serebii. A level still not found is a `no-source` marker, never an assumed 1.
- Green Candy Apple lists Exp. Point Power twice, for Steel and Water. Both rows ship.
- The Paldea and Lumiose restaurants named Sushi High Roller get two IDs: `sushi-high-roller-paldea` and `sushi-high-roller-lumiose`.

### `lumiose-cafes.json` (decided in auto mode)

For `legends-za`. `cafes`: `{id, name, location, menus: {coffee?, tea?, other?}}`, each menu a list of `{name, price, condition?}`. 17 cafés, 126 rows.

- The price is on the menu row, because one drink costs different amounts by café: Roserade Tea is 350 to 900.
- `condition` is structured. Pantrio Tea has `{sideMission: 18}`.
- `effect`, once for all: `{healsParty: true, raisesFriendshipOf: "lead", friendship: <no-source marker>}`.
- The spelling is "Robustaryu Coffee", as Serebii and two of the pages have it. Two Bulbapedia pages say "Robstaryu".

### `lumiose-restaurants.json` (decided in auto mode)

`restaurants`: `{id, name, location, xy: {...}, legendsZa: {...}}`, four rows. The two games' rules differ, so nothing in one block applies to the other.

| `id` | `xy`: price; turns by format; perfect reward; discount style; access | `legendsZa`: price; courses; reward; side mission |
| --- | --- | --- |
| `restaurant-le-nah` | 3,000; double 2, 2, 2; 15 Tiny Mushroom; 25; none | 3,000; 3; 5 Tiny Mushroom, 3 Exp. Candy S; 29 |
| `restaurant-le-yeah` | 15,000; triple 3, 4, 3, 3, rotation 6, 6, 6, 6; 20 Big Mushroom; 90; none | 15,000; 5; 30 Tiny Mushroom, 4 Exp. Candy M; 60 |
| `restaurant-le-wow` | 100,000; double 2, 2, 3, 2, 2, triple 4, 3, 3, 3, 3, rotation 6, 6, 6, 6, 4; 25 Balm Mushroom; 190; Champion | 100,000; 10; 10 Pearl String, 10 Exp. Candy L; 94 |
| `sushi-high-roller-lumiose` | 500,000; double 3, 3, 3, 3, 3, triple 3, 3, 3, 3, 5, rotation 6, 6, 6, 6, 7; 25 Big Nugget; 255; Champion and style 90 | 30,000; 5; 2 Big Nugget, 1 Seed of Mastery; 73 |

- `xy`: `{price, meals: [{format, turns: [..]}], perfectReward: {item, count}, discountStyle, access?: {champion, style?}}`. `turns` is in course order.
- `legendsZa`: `{price, courses, rewards: [{item, count}], condition: {sideMission}, opponentsAtOnce?, countsForMablesResearch?}`. Only Sushi High Roller has the last two: 3 and false.
- `xyRules`, once: `rewardLostPerFaint` 1, `rewardLostPerTurnOff` 1, `discountPercent` 10, `tip` 10,000, `healsBetweenCourses` true. `legendsZaRules`: `healsBetweenCourses` false.
- Trainer teams stay in [ticket 019](./019-trainer-records.md)'s records, and the docs point there.
- Serebii's [restaurants page](https://www.serebii.net/xy/restaurants.shtml) gives the same X and Y prices and rewards. Its access note for Sushi High Roller names the Looker quest instead of style. Bulbapedia wins, and the conflict is recorded (agent).

### `juice-shoppe.json` (decided in auto mode)

For `x-y`.

- `juices` (10): `{id, name, effect, stat?, unitPrice?, premade?: {min, max, style}, mix}`. `mix` is one of `{kind: "two-colors"}`, `{kind: "one-color", color: "red"}` (the color of `berries`) or `{kind: "pair", items: ["lansat-berry", "starf-berry"], levels?: 3}`. A pair goes before the color rules. `effect` is `friendship`, `effort-values`, `level` or `reset-effort-values`.

| Juices | `unitPrice` | `premade` | `mix` |
| --- | --- | --- | --- |
| Colorful Shake | 100 per friendship point | 10 to 100, style 0 | two colors |
| Purple, Red, Yellow, Blue, Green, Pink Juice: HP, Attack, Defense, Sp. Atk, Sp. Def, Speed | 100 per effort value | 4 to 32, style 25 | one color, each juice its own |
| Rare Soda | 10,000 per level | 1 to 3, style 90 | Lansat and Starf, 3 levels |
| Ultra Rare Soda | 10,000 per level | 4 to 5, style 255 | Enigma and Roseli, 5 levels |
| Perilous Soup | none, cannot be bought | none | Kee and Maranga |

- `berries` (67): `{item, color, group}`, with `group` 1 to 3.
- `strengths`: the two-color shake by group pair (12, 16, 24 / 24, 32 / 32), two of the same Berry (4, 8, 12) and two different Berries of one color (8, 12, 16 / 16, 32 / 32). Mixing results follow from these, so no result table ships.
- `rules`: `friendshipFromEffortJuice` 4, `premadePerDay` 1, `mixesPerDay` 1, and `choices` `[{style: 0, count: 1}, {style: 25, count: 2}, {style: 90, count: 3}]`. Sodas trigger no evolution and no move learning: `sodaEvolves` and `sodaTeachesMoves` are false.
- The Berry colors stay apart from the `{item, color}` rows of `cooking/pokeblocks.json`, because the games differ. The build compares the two lists and reports each mismatch.

### `alola-food.json` (decided in auto mode)

For `sun-moon` and `ultra-sun-ultra-moon`.

- `malasadas` (6): `{id, name, flavor?, price: 200, locations}`. Mythic Malasada has no `flavor`, is sold at all three shops and has `schedule: {daysOnSale: 7, daysOffSale: 31, startsAt: "off-sale"}`: the 31 days run from the end of the sale week, and the day the adventure starts, or the day the 3DS clock is changed to, counts as the first day off sale. `maxFullnessLevel` is 3, because a Pokémon at fullness level 4 or more cannot eat one. Affection points stay in `side-features/pokemon-refresh.json` ([ticket 032](./032-pelago-refresh-shape.md)).
- `drinks` (6) `{id, name}`, `drinkPrice` 198, and `cafes` (15) `{location, drinks: [three IDs]}`. The docs say the drinks have no effect.
- `dailyBonus` (7): `{day, item}`, for the first drink of a day. The 12 beans stay in `cooking/poke-beans.json`, and the bean colors are left out, as ticket 027 decided.
- `beanRewards` (10): `{beansFed, item}`, a Rare Candy at 5, 10, 20, 50, 100, 200, 500, 1,000, 10,000 and 100,000 beans fed in total (agent: on the same page, and in no other ticket).
- The page names no games for the bonus and the bean rewards. The build confirms them on another allowed page. If it cannot, their `versionGroups` is a `no-source` marker.

### Build conditions

- Check the 87 dish texts against a second source, so no wiki prose ships. Text that fails is left out and listed.
- The build fails unless it finds 19 eateries, 87 dishes, 17 cafés, 126 café rows and 67 Juice Shoppe Berries.
- Compare the Z-A café prices with Serebii's [cafés page](https://www.serebii.net/legendsz-a/cafes.shtml), which lists the same menus.
- Size: about 11 kB compressed (estimate): ticket 035's 10 kB plus branches and the X and Y restaurants.

### Gaps for `docs/limitations.md`

The four dish levels if Serebii lacks them, the friendship a Z-A café drink gives, how many pieces a sandwich ingredient puts on the bread and how many fit (ticket 035), and how the pre-made juice of the day is picked.

### Not shipped

Where in a town a branch stands, café and restaurant descriptions, bean colors, and the wiki's own prose. The Battle Café, Battle Buffet and Mauville Food Court wait for [ticket 038](./038-cafe-buffet-rewards.md). If it finds data, that joins this folder. Café Cabin and Outskirt Stand sell bag items, so they are `Shop` rows.

## Handoff

Branch `t3/meals-stalls-auto-mode-shape`, at the `wip:` commit that adds this section. Auto mode, child of wayfinder-master, tag `restore-omitted-data-037-1798404363`.

**Done:** grilling (one round, settled), draft answer, report, `CONTEXT.md` terms, council round 1, fixes for every problem it raised.

**Left, in order**
1. Council round 2 (rounds used: 1 of 5): a new council, both seats, whole work. `gpt` was skipped: Copilot credits 17, at or below 20.
2. Rename `## Draft answer` to `## Answer`, tick "Done when", delete this section, fill `## Audit` in the report.
3. Commit, push without forcing, return `DONE`. Leave `map.md` alone. No tickets surfaced; [ticket 038](./038-cafe-buffet-rewards.md) covers the other food places.

**Round 1:** claude `claude-opus-5-6` 8, APPROVE. gemini `gemini-4-neon` 7, DISAPPROVE. None declined or rebutted.

| Problem | Seat | Status |
| --- | --- | --- |
| Blocking: Sushi High Roller (Paldea) has two menus by town, and dishes had no place | gemini | fixed with `locations` on the dish; needs its re-check |
| 31 third-menu café rows not counted | gemini | fixed: 126 rows and 51 names counted |
| `mix` had no shape, juices had no color | gemini | fixed: three `kind`s |
| "(×3)" branches | claude | fixed |
| Mythic Malasada's cycle start | claude | fixed: `startsAt`, `daysOffSale` |
| Z-A Sushi High Roller battles three at once, and they do not count for Mable's research | claude | fixed: two fields |

**Decisions:** in the draft answer and the [report](../assets/037-meals-stalls-shape-report.md). The user gave no answers.

**Read first:** this ticket, the report, `assets/035-meals-stalls-data.md`. The Bulbapedia page copies were deleted; fetch a page's wikitext with `action=raw` if a seat needs one.
