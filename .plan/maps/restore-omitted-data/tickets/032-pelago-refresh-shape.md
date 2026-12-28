---
type: grilling
blocked_by: [031-pelago-refresh-data]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T01:54:39Z
assets: [../assets/032-pelago-refresh-shape-report.md]
---

# How Poke Pelago and Pokemon Refresh data ship

## Question

What shape does the data found by [ticket 031](./031-pelago-refresh-data.md) take?

## Done when

- [x] Record shapes chosen

## Answer

Everything [ticket 031](./031-pelago-refresh-data.md) found ships except Mohn's lines. Isle Abeens visitors become ordinary encounters, affection levels and battle benefits join `battle-rules.json`, and the rest ships as four files in `data/side-features/`, outside the default import. Decided in auto mode on 2026-12-27 by the grilling stand-in, or (agent) while writing up. Options and audit: [report](../assets/032-pelago-refresh-shape-report.md). New terms are in `CONTEXT.md`.

Everything is `bulbapedia` unless a row says otherwise. As in ticket 027, `text` is always game text and `name` an official name. ID words are pkdex's own.

### Isle Abeens visitors are encounters (decided in auto mode)

They have a place, a level range and a percent rate, so they are `Encounter` rows in PokeAPI's location `poke-pelago`:

`{version: "sun", forme: "skarmory", method: "gift", conditions: [], minLevel: 37, maxLevel: 43, rate: 7.89}`

| Area | Levels | Rows in Sun, Moon, Ultra Sun, Ultra Moon |
| --- | --- | --- |
| `poke-pelago-akala-island-reached` (new, pkdex's own) | 11 to 17 | 12, 12, 11, 11 |
| `poke-pelago-ulaula-island-reached` | 21 to 27 | 18, 18, 17, 17 |
| `poke-pelago-poni-island-reached` | 37 to 43 | 21 each |
| `poke-pelago-elite-four-defeated` | 49 to 55 | 25 each |

- 300 rows, about 1.8 kB compressed as one list (counted from the page's tables).
- Only the after-Champion columns are split by game. In the shared columns the build gives a version exclusive to the game whose Champion column has it: Rufflet (Sun), Vullaby (Moon), Houndour (Ultra Sun), Electrike (Ultra Moon). With that split every stage adds up to 99.93 to 100.05. The build fails outside 99.9 to 100.1.
- **Exact rates.** Bulbapedia's rate replaces PokeAPI's rounded 8 for Skarmory and Lapras. This is an exception to [ticket 012](./012-places-encounters-prices.md), where PokeAPI's row stays; the four replaced rows (each species in both games of its pair) are reported.
- `rate` may have two decimals in the four Pelago areas only. The check for whole or half percents stays everywhere else. The docs on `Encounter.rate` say so.
- `method` stays PokeAPI's `gift`. Visitors come back, so they are not `SpecialEncounter` rows.
- The build fails if PokeAPI adds the new area or more Pelago rows.
- The level table stands under Sun and Moon only. Serebii's Ultra page gives the same levels, so the Ultra rows' levels are `serebii`.

### Battle rules (decided in auto mode)

`battle-rules.json` gets `affection`, for `x-y`, `omega-ruby-alpha-sapphire`, `sun-moon` and `ultra-sun-ultra-moon`. It is the only home of the level thresholds. Ticket 031 says [ticket 013](./013-battle-values-rules.md) covers the benefits, but neither 013 nor [023](./023-formula-constants.md) holds the ones marked new here.

- `levels`: `{level, minPoints}`: 0, 1, 50, 100, 150, 255 for levels 0 to 5.
- `benefits`: `{effect, minPoints, ...}`. The highest matching row of an effect applies.

| `effect` | Rows |
| --- | --- |
| `experience` | from 50: `multiplier` 1.2 (4915/4096 in Generation 7), as ticket 023 found |
| `endure` (new) | `chance` 10 from 100, 15 from 150, 20 from 200, 25 from 255; rolled for each hit |
| `cure-status` (new) | from 150: `chance` 20, at the end of the turn. The page says "level 4 and higher" |
| `evade` (new) | from 200: `accuracyReduction` 10, not against moves that cannot miss |
| `critical-hit` (new) | from 255: `chanceMultiplier` 2 |

- `disabledIn`: `mega-evolved`, `link-battle`, `battle-facility`. The page says these battles have no affection benefit at all, so one list covers every row.

### `side-features/poke-pelago.json`

For `sun-moon` and `ultra-sun-ultra-moon`. (decided in auto mode) for the paths and unused visitors; (agent) for the field names.

`islands`: `{id, name, phases: [...], ...}`. Every phase row has `{phase, pokemonNeeded?, plainBeansNeeded?}`: the Pokémon the player must have in the PC Boxes, and the Plain Beans that one step uses up. Isle Abeens phase 1 needs none, so it has neither.

| Island | Also in each phase | Also on the island |
| --- | --- | --- |
| `isle-abeens` | none | `visitorHours` 24, `beansOnGround` 20, `boxPokemon` `{min: 6, max: 18}` |
| `isle-aplenny` | `plots` 6, 12, 18 | `boxPokemon` `{min: 3, max: 9}` |
| `isle-aphun` | `itemsPerExpedition` 2, 4, 6 | `expeditionHours` 24, `boxPokemon` `{min: 6, max: 18}`, `paths` |
| `isle-evelup` | `groups` 1, 2, 3; `experiencePerSession` 50, 150, 300; `effortValuesPerSession` 1, 2, 4 | `sessionMinutes` 30, `sessions` `{min: 1, max: 99}`, `groupSize` `{min: 1, max: 6}`; experience has no bonus for outsiders |
| `isle-avue` | `capacity` 6, 12, 18; `relaxHours` 4, 2, 1 | `friendshipPerTick` 5, `eggCyclesPerTick` 1, `overheatAfterHours` 24, `overheatedFriendshipPerTick` -5, `overheatAgainAfterHours` 25, `groupSize` `{min: 1, max: 6}`, `messages` |

- `boxPokemon` depends on the phase, but the page gives only the range.
- Bulbapedia wins two conflicts with Serebii: Aplenny phase 3 needs 45 Pokémon and 135 beans, and Aphun phase 3 needs 180 beans.
- Top level: `crateSpeed` 2 (a filled bean crate makes an island's timer run twice as fast) and `completionReward` `{rainbowBeans: 10}`.
- `messages`: `{text, minFriendship, maxFriendship}` four times (0 to 99, 100 to 199, 200 to 254, 255) and `{text, state: "overheated"}` once. Bulbapedia's ranges win over Serebii's.

**Isle Aphun paths:** `{id, name, text, phase, items: [{item, rarity, phase?, versionGroups?}]}`. `phase` on the path is the one that opens it. `rarity` is `very-common`, `common`, `rare` or `very-rare`, an order without known percentages. A row without `versionGroups` holds in both groups.

- Odd-Shard (phase 1, 8 rows), Brilliant-Stone (2, 15) and Rare-Treasure (3, 19) are the page's rows. Comet Shard on the first path and the ten fossils on the last are Ultra Sun and Ultra Moon only.
- **Interesting-Item (phase 2) is written out**, not left as a rule. The page says it gives any item of the open paths at the same rarity, with two exceptions: Hard Stone is `very-common`, and in the Ultra games Comet Shard is absent in phase 2 and `rare` in phase 3. No other item is on two paths, so nothing is invented. The path then has 39 item rows: 21 from phase 2, and 18 more with `phase: 3` (8 in both groups, the 10 fossils in the Ultra games). The build makes them from the other paths and fails if another item turns up on two paths.

**`unusedVisitors`:** `{version, forme, minLevel: 1, maxLevel: 7, rate}`, 22 rows, for the stage before Akala Island. The data is in the games, but the Pelago cannot be visited until after that stage, so these are not encounters and the docs say nobody can meet them. Sun and Moon: five species at 18.75, plus Rufflet (Sun) or Vullaby (Moon) at 6.25. The Ultra games: five species at 20. The Ultra games' levels are `serebii`.

### `side-features/pokemon-refresh.json` (decided in auto mode)

For `sun-moon` and `ultra-sun-ultra-moon`. `actions`: `{action, when?, affection, fullness, enjoyment, versionGroups?}`. All three stats run from 0 to 255, and 0 means the page states no change. `when` has a closed set of keys, and the build fails on another one.

| `action` | `when` | affection, fullness, enjoyment |
| --- | --- | --- |
| `pet` | `{spot: "normal", enjoymentBelow: 205}` / `{spot: "normal", enjoymentFrom: 205}` | 4, 0, 40 / 2, 0, 40 |
| `pet` | `{spot: "favored", inARowBelow: 4, enjoymentBelow: 220}` / `{..., enjoymentFrom: 220}` | 4, 0, 30 / 2, 0, 30 |
| `pet` | `{spot: "favored", inARowFrom: 4, enjoymentBelow: 205}` / `{..., enjoymentFrom: 205}` | 4, 0, 40 / 2, 0, 30 |
| `pet` | `{spot: "disfavored"}` | 0, 0, 20 |
| `feed-malasada` | `{flavor: "disliked"}` / `"neutral"` / `"liked"` | 3 / 5 / 10, 255, 0 |
| `feed-mythic-malasada` | | 13, 255, 0 |
| `care` | | 4, 0, -51 |
| `enter-battle` | | 0, -25, -25 |
| `high-five` | | 0, 0, -2 |
| `switch-to` | `{needsCare: false}` | 0, 0, -2 |
| `walk` | `{steps: 50}`, about, for the whole party, not in Festival Plaza | 0, -1, -1 |
| `photo-club` | Ultra Sun and Ultra Moon only | 10, 0, 0 |

- At most one `pet` row matches a given case.
- That is 17 of the page's 23 rows. The six bean rows stay in `cooking/poke-beans.json` ([ticket 027](./027-cooking-data-shape.md)), and the docs point there.
- `careTools`: `medicine`, `comb`, `brush`, `towel`, `dryer`. The page's example moves do not ship, because a partial list looks complete.

### `side-features/petting.json` (decided in auto mode)

Pokémon-Amie and Pokémon Refresh share it.

- `effects`: `{id, stopsPetting}`: `burning`, `cutting`, `freezing` and `paralyzing` stop it; `gooey`, `haunted` and `slimy` do not.
- `formes`: `{forme, effect, wholeBody?}`, 140 rows. `wholeBody: true` is on the 22 that say "entire body". Without it the effect is on part of the body, and which part is a gap. Rotom has two rows.
- `highFives`: `{forme, versionGroups?}`, 102 rows: the page's 97, with its "Cosplay Pikachu and all forms" as six formes. Zigzagoon, Ralts, Latias and Latios name `omega-ruby-alpha-sapphire`, `sun-moon` and `ultra-sun-ultra-moon`.
- `highFiveRules`: `{minAffection: 5, holdSeconds: 5}`; the seconds are approximate.
- `spotAtZeroAffection`: `"normal"`. While a Pokémon has 0 affection, every spot counts as a normal one, so the `favored` and `disfavored` rows start at 1 point.
- The page does not state games per row. The docs say that a row without `versionGroups` means "games not stated", and that the reader must check that the forme is in the game. A row covers only the forme it names, not its Mega or other formes.

### `side-features/affection-messages.json` (decided in auto mode)

`messages`: `{event, minLevel?, maxLevel?, minFriendship?, against?, text, versionGroups?}`. Ticket 031 counted 56 source strings; the rows will be a few more, because the splits below make extra ones.

- `event` is `send-out`, `waiting`, `switch-out`, `battle-start`, `endure`, `super-effective`, `low-hp`, `hp-item`, `asleep`, `evade`, `critical-hit` or `cure-` with the status.
- `against` marks the "nodded in understanding" line, which always appears in the battles it lists. Its closed set is `gym-leader`, `elite-four`, `champion` for Generation 6, and `captain`, `kahuna`, `guzma`, `lusamine`, `elite-four`, `professor-kukui`, `red`, `blue`, `title-defense` (the player defends the Champion title) for Generation 7. Other `battle-start` lines replace the `waiting` line one time in five: `battleStartChance` 20.
- `animations`: `{minLevel, maxLevel, animation}`: `shakes-twice` (2), `jumps-twice` (3), `looks-right` (4 to 5), also at the start of a battle.
- Placeholders are `{pokemon}` and `{trainer}`; any other fails the build. The page's double text "`<Trainer>`'s / your" becomes two rows.
- Texts the page does not tie to a game have no `versionGroups`, with the same meaning as above.
- **Generation 8:** the endure and critical-hit texts also appear in Brilliant Diamond and Shining Pearl, and the critical-hit text in Sword and Shield. Those games have no affection level, so they are rows of their own without `minLevel`. The build looks for the friendship threshold on Bulbapedia's Friendship page and ships it as `minFriendship`; if it is not there, the docs say it has no source. Every other row must have `minLevel`.

### Build conditions

- Check the messages and path texts against a second source, so no wiki prose ships. Text that fails is left out and listed.
- `pokemon-amie.json` joins this folder if [ticket 033](./033-amie-data.md) finds data. It reuses `petting.json` and `affection-messages.json`.
- Size: about 5 kB compressed, from ticket 031's measured parts and the visitor rows counted here. The two copies of the visitor rows (area and forme files) are not measured.

### Gaps for `docs/limitations.md`

Favored and disfavored petting spots, the body part of an effect, the games of each effect and high five, which moves and weather call for each care tool, the chance that a Pokémon needs grooming, which species can be combed or skip the dryer, Aphun item percentages, `boxPokemon` by phase, and Evelup drink names and descriptions other than Level Boost Drink.

### Not shipped

- Mohn's 95 lines (5.9 kB compressed). They are character dialogue, which [ticket 019](./019-trainer-records.md) leaves out, and their page is marked incomplete. A source exists, so this is a choice and not a gap.
- The wiki's own prose, such as its advice on how to pet.
- Bean values and Isle Aplenny Berry hours and yields, which tickets 027 and [022](./022-later-contest-berry-shape.md) already place.
