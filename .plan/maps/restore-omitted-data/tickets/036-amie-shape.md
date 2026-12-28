---
type: grilling
blocked_by: [033-amie-data]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-28T03:03:06Z
assets: [../assets/036-amie-shape-report.md]
---

# How Pokemon-Amie data ships

## Question

What shape does the data found by [ticket 033](./033-amie-data.md) take? [Ticket 032](./032-pelago-refresh-shape.md) says it joins `data/side-features/` and reuses `petting.json` and `affection-messages.json`.

## Done when

- [x] Record shapes chosen

## Answer

Everything [ticket 033](./033-amie-data.md) found ships in one file, `data/side-features/pokemon-amie.json`, outside the default import. Petting effects, high fives and messages stay in the shared files of [ticket 032](./032-pelago-refresh-shape.md), and Poké Puff numbers stay in `cooking/poke-puffs.json` ([ticket 027](./027-cooking-data-shape.md)). Decided in auto mode on 2026-12-27 by the grilling stand-in, or (agent) while writing up. Options and audit: [report](../assets/036-amie-shape-report.md). "Décor item" is a new term in `CONTEXT.md`.

The file is for `x-y` and `omega-ruby-alpha-sapphire`. Everything is `bulbapedia`. `name`, `title` and `fiveStarTitle` are game text; ID words are pkdex's own.

### Décor (decided in auto mode)

`decor`: `{id, name, kind, category, starter?}`, 206 rows in the page's order: `{id: "leaf-cushion", name: "Leaf Cushion", kind: "cushions-1", category: "grass", starter: true}`. They are not bag items, so they are not in `dex.items`.

- `kind`: `wallpaper` (34), `cushions-1` (52), `cushions-2` (52), `objects-1` (34), `objects-2` (34).
- `category`: a type ID, `color`, `cloud`, `pattern` or `classy`.
- The build fails unless there are 206 unique IDs and 11 starters, and every category is in exactly one set.

`decorSets` says how each set is earned. An item's set follows from its category, so it is not repeated on the item.

| `set` | `categories` | `unlock` | `fiveStars` | `affection` |
| --- | --- | --- | --- | --- |
| `a` | color | | easy, all three games | |
| `b` | pattern | | normal, Berry Picker and Tile Puzzle | 25 |
| `c` | cloud | | normal, Head It | 50 |
| `d` | the 13 other types | normal | hard, all three | 75, 100 |
| `e` | dragon, fairy, fire, grass, water | hard | unlimited, all three | 150 |
| `f` | classy | unlimited | | 255 |

- `unlock` is the difficulty that gives an item when it is unlocked. `fiveStars` is `{difficulty, games}`. `affection` lists the points at which a Pokémon gives one.
- `decorRules`: `maxPlaced` 30 (wallpaper not counted), `maxFromMinigamesPerVisit` 1 (only the latest item is received).

### Stat events (decided in auto mode)

`actions`: `{action, when?, appliesTo?, affection, fullness, enjoyment, versionGroups?}`. All three stats run from 0 to 255, and 0 means the page states no change. "From" includes the number and "Below" does not, as in Refresh. `when` has a closed set of keys, and the build fails on another one. Without `appliesTo`, a row is for the active Pokémon.

| `action` | `when` | affection, fullness, enjoyment |
| --- | --- | --- |
| `pet` | `{spot: "normal", enjoymentFrom: 20, enjoymentBelow: 35}` | 1, 0, -20 |
| `pet` | `{spot: "normal", enjoymentFrom: 35, enjoymentBelow: 50}` | 2, 0, -35 |
| `pet` | `{spot: "normal", enjoymentFrom: 50}` | 3, 0, -50 |
| `pet` | `{spot: "favored", enjoymentFrom: 16, enjoymentBelow: 42}` | 1, 0, -16 |
| `pet` | `{spot: "favored", enjoymentFrom: 42}` | 3, 0, -42 |
| `pet` | `{spot: "disfavored"}` | 0, 0, -20 |
| `win-making-faces` | | 8, -50, 80 |
| `win-minigame` | `{games: ["tile-puzzle"], difficulties: ["easy", "normal"]}`, `appliesTo: "participants"` | 0, -110, 30 |
| `win-minigame` | Tile Puzzle `hard` and `unlimited`, and the other two games at any difficulty: two rows, `appliesTo: "participants"` | 0, -110, 80 |
| `open-minigame` | `{oncePerLoad: true}`, Making Faces included | 0, 0, 10 |
| `open-play` | | 0, 0, 10 |
| `talk` | | 0, 0, 5 |
| `hit` | | 0, 0, -5 |
| `high-five` | | 0, 0, 10 |
| `walk` | `{steps: 50, enjoymentBelow: 70}` / `{steps: 50, enjoymentFrom: 70}` | 0, -1, 1 / 0, -1, 0 |
| `enter-battle` | | 0, -10, 5 |
| `contest` | `{originalTrainer: true}`, `appliesTo: "participants"`, `omega-ruby-alpha-sapphire` only | 20, 0, 0 |
| `hotel-richissime` | `appliesTo: "party"`, `x-y` only | 30, 255, 0 |

- That is 20 rows from 18 of the page's 26 events: walking is split because only the enjoyment gain has a condition, and the second minigame event is split so each row is a plain list of games and difficulties (agent).
- The six whole-puff events and the partly eaten one stay in `poke-puffs.json`, and the docs point there.
- The last event is a rule: `trade` `{affectionResetTo: 0, restoredForOriginalTrainer: true}`. Fullness and enjoyment do not change.
- Below 20 (normal) or 16 (favored) enjoyment, petting gains no affection. The page does not give the enjoyment change, so there is no row, and the docs say so. They also say that petting lowers enjoyment here and raises it in Refresh.
- Level points stay in `battle-rules.json`. The docs of this file say fullness and enjoyment use the same points in Generation 6.

### Minigames (decided in auto mode)

`minigames`: `{id, difficulties: [{difficulty, title, fiveStarTitle, ratings, ...rules}], ...rules}` for `berry-picker`, `head-it` and `tile-puzzle`, each with `easy`, `normal`, `hard` and `unlimited`.

- `ratings`: seven `{stars, <threshold>, rewards}` for 0, 1, 2, 3, 4, 4.5 and 5 stars: `{stars: 1, minBerries: 5, rewards: ["basic-sweet", "basic-mint"]}`.
- The threshold is `minBerries` (Berry Picker), `minPoints` (Head It), `maxSeconds` (Tile Puzzle, easy to hard) or `minPuzzles` (Tile Puzzle, unlimited). Each rating has exactly one, except that 0 stars in a timed puzzle has none, because any slower time gets it.
- **Puff IDs** are `{level}-{flavor}`, such as `deluxe-mint` and `supreme-spring`. `poke-puffs.json` gets the same 26 IDs (20 ordinary, 6 Supreme), and the build fails on an unknown one. An ID listed twice means two puffs.
- **Tile Puzzle, unlimited, 4 stars** lists Deluxe Mint twice, which may be a typo for Deluxe Mocha. If the build finds an allowed second source that says Mocha, Mocha ships and the conflict is recorded. Otherwise the page's list ships and the docs name the doubt.
- `minigameRules`: `participants` 3 (without three healthy Pokémon no game starts), `starsToUnlockNext` 3, `partners` `{pick: "lowest-enjoyment", tie: "party-order", tieExcept: ["tile-puzzle"]}`. Partners must be healthy: not fainted and without a status condition. The page does not say how Tile Puzzle breaks a tie.

Rules, as named numbers (agent for the field names):

| Game | On a difficulty | On the game |
| --- | --- | --- |
| `berry-picker` | `seconds` 60 or `misses` 3 (unlimited); `berries` as item IDs: Razz, Bluk, Pinap / plus Wepear, Magost / plus Durin, Nomel, and `berryCount` 5 alone for unlimited, because the page does not name its Berries; `rotation` `[{pokemon, berries?, waitSeconds, minWaitSeconds?}]`: one Pokémon for 10 Berries, two for 15, then three until time runs out; unlimited 5, 10, 15, 5, 10, 15, 5, 15, 30. `waitSeconds` is 3 everywhere. `minWaitSeconds` 2 is on the one- and two-Pokémon steps of hard, where the wait shortens; it is 3 again with three Pokémon | |
| `head-it` | `seconds` 60 or `misses` 3 (unlimited); `feverHits` 5 on easy, 15 above; `bigBall` `{perfect: 50, late: 10}` except on unlimited; `phases` `{color, pokemon, seconds?}`: pink 1, yellow 2, blue 3, 20 seconds each, and on unlimited the same three repeating without `seconds`, because the time varies | `hitPoints` `{sweetSpot: 3, imperfect: 1}`, `feverMultiplier` 2 (from the hit after the one that starts it, not on combo bonuses), `comboBonuses` 10 at every 10th hit, 50 at every 50th, 100 at every 100th, only the highest counting; `longestComboPointsPerHit` 1; `maxMainScore` 999, `maxLongestComboBonus` 999 |
| `tile-puzzle` | `rows` and `columns`: 4 by 5, 5 by 6, 6 by 8. Unlimited: `puzzleOrder` easy, normal, hard, repeating; `startSeconds` 30; `secondsPerTwoTiles` 1; `puzzleBonusSeconds` `{start: 29, stepDown: 1, min: 5}`; `pointsPerTile` 1; `puzzleBonusPoints` 80, 100, 200, each times how often that puzzle size was finished; `maxScore` 49999 | |

`makingFaces`: `requestsToWin` 5, `gesturesToStart` 3.

### Visitors (decided in auto mode)

`visitors`: `groupSize` 3, `talkSeconds` 30, `maxUnclaimedGifts` 6, and:

- `placedPuffs`: `{puffLevel, groups?, minSet, minPuffLevel}`, 7 rows. `groups` is how many groups the puff lasts for.

| `puffLevel` | `groups` | `minSet`, `minPuffLevel` |
| --- | --- | --- |
| `none` / `basic` / `frosted` / `fancy` | none / 1 / 2 / 3 | `a`, `basic` |
| `deluxe` | 4 | `b`, `frosted` |
| `supreme-seasonal` | 5 | `c`, `fancy` |
| `supreme-special` (Wish and Honor) | 7 | `d`, `deluxe` |

- `sameEvolutionLine`: `{gift: "any", ignoresPlacedPuff: true}`. `sharedType`: `{gift: "decor-of-type"}`, used when the visitors are not all of one line. If they share two types, `tieBreak: "first-type-of-first-listed"`: the first type of the Pokémon named first when the gift is received. The seven Décor items follow from `decor`.
- `conversations`: `{icons, sets?, puffLevels?, minHeartShare?}`, 7 rows. Icons are pkdex's own words: `question`, `ellipsis`, `exclamation`, `double-exclamation`, `triple-exclamation`, `note`, `heart`.

| `icons` | `sets` | `puffLevels` |
| --- | --- | --- |
| question, ellipsis | `a` | basic |
| question, ellipsis, exclamation | `b` | frosted |
| ellipsis, exclamation, note | `c` | fancy |
| exclamation, double-exclamation, note, heart | `d`, `e` | deluxe |
| exclamation, double-exclamation, triple-exclamation, note, heart | `e` | |
| exclamation, double-exclamation, note, heart, with `minHeartShare` 50 (percent) | `f` | |
| double-exclamation, triple-exclamation | | `supreme-special` |

- Both special rules always show the set D conversation: `specialRuleConversation: "d"`, whatever the gift is.
- `specialGifts`: `{puff: "supreme-wish", when: "player-birthday"}` and `{puff: "supreme-honor", when: "hall-of-fame"}`.
- Where the four seasonal Supreme puffs come from is not repeated: the reward lists say it. The build checks them against the Poké Puff page: Spring from all three unlimited games, Summer from Head It, Autumn from Berry Picker, Winter from Tile Puzzle.

### Cues (decided in auto mode)

`cues`: what the Pokémon shows at certain points.

- `needIconBelow` 50 (for the lower of fullness and enjoyment, fullness on a tie), `happyNoteFrom` 200 (both stats), `danceAtAffection` `[50, 100, 150, 200, 255]`, `sparklesAtEnjoyment` 255, `stopsAtFullness` 0, `refusesPuffAtFullness` 255.
- `biteSpeed`: `{fullnessBelow: 198, speed: "quick"}`, `{fullnessFrom: 198, fullnessBelow: 214, speed: "slows-partway"}` (not for two-bite species) and `{fullnessFrom: 214, speed: "slow"}`.

### Shared files

`petting.json` and `affection-messages.json` do not change. `highFiveRules` and `spotAtZeroAffection` hold for Pokémon-Amie too. The four species marked as starting in Omega Ruby and Alpha Sapphire already carry their version groups.

### Size

About 5 kB compressed: ticket 033's 4 kB, plus about 1 kB for Décor IDs (measured: 2.7 kB with IDs against 1.7 without). Not measured as a built file.

### Build conditions

- Check Décor names and rating titles against a second source, so no wiki wording ships. Ticket 033's loose comparison with Serebii left 15 of the 206 names unmatched. A name that still differs keeps Bulbapedia's spelling and is listed.
- Look for the second source on the doubled Deluxe Mint, as above.

### Gaps for `docs/limitations.md`

The faces Making Faces asks for, which species eat a puff in two, three or five bites, which species fill both screens, the affection a visitor group needs for each gift set, the chance of each gift, visitor stay chances (observed approximations only), the enjoyment change when petting below 20 or 16, what counts as winning a minigame, how Tile Puzzle picks partners on a tie, the Berries of unlimited Berry Picker, its rotation and waiting times after 110 Berries, and Head It's falling speeds. Favored and disfavored petting spots are already listed by ticket 032. Reward lists and points per action have one source.

### Not shipped

The Hotel Richissime gift bug, camera and petting advice, and the wiki's own prose.
