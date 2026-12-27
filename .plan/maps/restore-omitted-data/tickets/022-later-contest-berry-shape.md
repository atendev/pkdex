---
type: grilling
blocked_by: [017-later-contest-berry-values]
assets: [../assets/022-later-contest-berry-shape-report.md]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T23:46:22Z
---

# How later contest values and per-game berry values ship

## Question

Which of the values found by [ticket 017](./017-later-contest-berry-values.md) ship, in what shape, and how are the holes and the two wrong Kee and Maranga growth times handled?

## Done when

- [x] Each value has a shape or is listed as a gap
- [x] The shipped growth-time unit problem has a recorded fix

## Draft answer

All values [ticket 017](./017-later-contest-berry-values.md) found ship, in the shapes below. Decided on 2026-12-27: (decided in auto mode) by the grilling stand-in, or (agent) while writing up. Options, reasons and audit: [report](../assets/022-later-contest-berry-shape-report.md). New terms are in `CONTEXT.md`.

This replaces the `contest` and `berry` shapes of [Which species and item facts get fields](./009-species-item-fields.md). Neither has been built, so nothing published changes and no wrong growth time has shipped.

### Contests on a move (decided in auto mode)

`Move.contests` has one complete block per contest system, each left out where the move is not in it:

| Block | Shape | Games | Moves | Source |
| --- | --- | --- | --- | --- |
| `contest` | `{type, effect, combosInto?}` | `ruby-sapphire`, `emerald` | 354 | `pokeapi` |
| `superContest` | `{type, effect, combosInto?}` | `diamond-pearl`, `platinum` | 467 | `pokeapi` |
| `contestSpectacular` | `{type, effect, combosInto?}` | `omega-ruby-alpha-sapphire` | 621 | `bulbapedia` |
| `superContestShow` | `{effect, hype?}` | `brilliant-diamond-shining-pearl` | 512 | `bulbapedia` |

- `type` is one of the slugs `cool`, `beauty`, `cute`, `smart`, `tough` in every block. The wiki writes "Beautiful" and "Clever" for Omega Ruby and Alpha Sapphire, and a checked-in map joins them.
- `effect` is a number into the block's table in `contests.json`. `combosInto` lists the moves that may follow. The build fails if a listed move lacks the same block.
- `hype` is 1, 2 or 3. It is left out on the 25 moves whose hype comes only from groove.
- One block can serve several games because their tables agree. `pokeruby` and `pokeemerald` hold the same type, effect and combos for all 354 moves, and PokeAPI's types match them. `pokediamond` matches PokeAPI's type and effect on all 467 moves. The build runs the same check on `pokeplatinum`, whose move files hold both fields.
- A blank `jam6` (14 moves) takes the jam of the other moves with the same effect sentence, which is 0 in every case.

`contests.json` holds six objects:

| Key | Shape |
| --- | --- |
| `systems` | the four block names, each with `versionGroups`, so code can go from a game to its block |
| `types` | as in ticket 009, plus `spectacularName` on `beauty` ("Beautiful") and `smart` ("Clever") (agent) |
| `contestEffects`, `superContestEffects` | ticket 009's `effects` and `superEffects`, renamed |
| `contestSpectacularEffects` | `{appeal, jam, text}`, `text` being the game's sentence. The numbers come from a checked-in table that maps each of the 39 spellings to one effect and merges the variants. Numbers are only ever added. An unknown spelling fails the build |
| `superContestShowEffects` | 17 rows of `{kind, label, seconds?, percent?, hypeBonus?, groove?, baseHype?}`, numbered the same way |

`kind` is `none`, `notes-not-judged` (5, 10 or 15 `seconds`), `groove-held` (5, 10 or 15 `seconds`), `dance-points-up` (`percent` 12, 23 or 35 for 10 `seconds`), `hype-up` (`hypeBonus` 1, 2 or 3 while `groove` is `positive` or `negative`) or `hype-from-groove` (`baseHype` 3 plus the groove level, -2 to 2). `label` is pkdex's own wording and is not called `text`, because `text` means game text.

### Berries on an item (decided in auto mode)

`Item.berry` is `{size?, firmness?, growth?, taste?, curry?, donut?, eReader?}`. `growth` and `taste` are lists of rows, and each row names its `versionGroups`. A version group appears once per list. It is not a history field: the snapshot is Scarlet and Violet's, which grow no Berries.

`size` (millimetres) and `firmness` come from `pokeapi` and name no game. The schema says that only Generation 3 and 4 values were confirmed.

**Growth**, from `bulbapedia`:

| `versionGroups` | Fields | Berries |
| --- | --- | --- |
| `ruby-sapphire`, `emerald` | `hours`, `yield` | 43 |
| `diamond-pearl`, `platinum`, `heartgold-soulsilver` | `hours`, `yield`, `soilDrying: {percent, everyHours: 1}` | 64 |
| `black-white`, `black-2-white-2` | `place: "dream-world"`, `hours`, `yield`, `soilDrying: {percent, everyHours: 3}` | 64; Bluk and Nanab hold a yield marker |
| `x-y` | `hours`, `yield`, `perWatering`, `perWeeding`, `perPest`, `pest` (species ID), `mutatesFrom?` | 67 |
| `omega-ruby-alpha-sapphire` | `hours`, `yield` | 67 |
| `sun-moon`, `ultra-sun-ultra-moon` | `hours`, `yieldByPhase` (three numbers, Isle Aplenny phases 1 to 3) | 67 |
| `brilliant-diamond-shining-pearl` | `hours`, `yield` | 67; every field of Kee and Maranga is a marker |

- `yield` is `{min, max}`.
- `mutatesFrom` is the pair of Berries that produces this one, on the 13 results. The parents are not marked, since that can be worked out.
- Dream World `hours` are 1.5 times the Generation 4 hours. The wiki states that rule and its template computes with it, so this is a calculation and not an estimate. The two pages that state a number of their own, Bluk and Nanab, give the same one: 12 hours.

**Growth-time unit fix.** `growthTime` and `maxHarvest` are gone. Every row gives `hours`, the total from planting to ripe, so no unit can be mixed up. PokeAPI's `growth_time` is hours per stage for 64 Berries and Generation 7's total for Kee and Maranga. It names no game, so it supplies nothing and only checks: times 4 it must equal the Generation 4 hours for the 64, and the two exceptions are listed with their exact value, 72. Its two rows with no English name (items 2278 and 2279) are left out of the check by ID. The build fails if any of this changes. Kee and Maranga become 96 hours in X and Y, 48 in Omega Ruby and Alpha Sapphire and 72 in Generation 7.

**Taste**, from `bulbapedia`:

| `versionGroups` | Fields | Berries |
| --- | --- | --- |
| `ruby-sapphire`, `emerald`, `firered-leafgreen` | `flavors`, `smoothness` | 43 |
| `diamond-pearl`, `platinum`, `heartgold-soulsilver`, `brilliant-diamond-shining-pearl` | `flavors`, `smoothness` | 64, and Roseli, whose row names the last group only |
| `sword-shield` | `flavors` | the 53 in the curry table |

- `flavors` holds only strengths above zero. Sword and Shield has no `smoothness`, which affects only Pokéblocks and Poffins.
- Kee and Maranga have one row labelled only "VIII", with flavors and no smoothness. It is read as Sword and Shield's: both Berries are in that game's curry table, and their pages give no Brilliant Diamond or Shining Pearl value. In Brilliant Diamond and Shining Pearl they get a row with `flavors` and `smoothness` as `no-source` markers.
- The 14 Berries outside the curry table get no Sword and Shield row.
- pret checks Generation 3 (`pokeemerald`, `pokefirered`) and Generation 4 (`pokeplatinum`). Where pret differs, its number ships.

**The rest:**

- `curry`: `{versionGroups: ["sword-shield"], rarity}`, a number from 1 to 30, from the curry table on Bulbapedia's `Berry` page. It feeds the friendship and experience a curry gives. The table lists 53 Berries: all 67 except Razz, Bluk, Nanab, Wepear, Pinap, Cornn, Magost, Rabuta, Nomel, Spelon, Pamtre, Watmel, Durin and Belue.
- `donut`: `{versionGroups: ["mega-dimension"], flavors: {sweet, spicy, sour, bitter, fresh}, levelBoost, calories}`, 66 items, strengths above zero only.
- `eReader`, on `enigma-berry` only: 12 entries of `{name, growth, taste, heldEffect?}`, with ordinary rows naming `ruby-sapphire`. The game has one item, so these are not items. `heldEffect` is `{kind: "cure", status}` on Pumkin (`freeze`), Drash (`poison`), Eggant (`infatuation`), Yago (`burn`) and Touga (`confusion`), and `{kind: "restore-lowered-stat"}` on Ginema. The other six have none. One of the 12 is a Generation 3 Chilan Berry, which is not the later `chilan-berry` item, so its values never go there.

**Hyper berries.** The 33 become items through a checked-in table: `name`, `introducedIn` 9, `category` `baking-only` (PokeAPI's category for Berries used only in cooking), `pocket` from the category, a sell price of 10 where the page gives it, and `donut`. They are present in `mega-dimension` only. The build fails if PokeAPI or `@pkmn` adds one, so none ships twice.

**Two damaged yields.** Oran's and Wiki's BDSP yield is mistyped on the wiki (`yield=2-5` and `yield=82-5`, where the parameter is `yield8`). Both ship as 2 to 5 from a two-row checked-in correction table. PokeAPI's maximum for both is 5. The build fails once the page is fixed, so the correction gets removed.

### Legends: Arceus farm (decided in auto mode)

`farm-harvests.json` holds all seven harvests of the wiki's one table, not only the two berry ones: `{id, name, versionGroup: "legends-arceus", cost, pokemonToCatch, unlockedByRequest?, crops, bumperCrops?}`. A crop is `{items, min, max}`, where several IDs in `items` mean any one of them (the mint harvest). [Places, encounters and prices to add](./012-places-encounters-prices.md) already gives the crop items their records. From `bulbapedia`.

### Missing values

A game with no growing or no source has no row, and the schema page lists which games those are. A hole inside a game that has a row is a `no-source` marker: the BDSP `hours`, `yield`, `flavors` and `smoothness` of Kee and Maranga, and the Dream World yields of Bluk and Nanab. Bulbapedia's `Berry` page counts both Kee and Maranga among that game's 67 Berries, so the values exist or may exist, which is what `no-source` means.

For `docs/limitations.md`:

- Every marker above, by Berry and game.
- Flavors and smoothness in Generations 5, 6 and 7: no source. Colosseum, XD, Let's Go, Legends: Arceus and Scarlet and Violet: none found.
- Berry growth does not exist in FireRed, LeafGreen, Let's Go, Sword, Shield, Scarlet, Violet or Z-A. Legends: Arceus has farm harvests instead.
- X and Y, Omega Ruby and Alpha Sapphire, Generation 7 and Brilliant Diamond and Shining Pearl values rest on Bulbapedia alone, contests included. So do Dream World yields, Sword and Shield flavors and curry rarity, donut values, e-Reader berries and farm harvests.
- The game's own sentences for Super Contest Show effects: only Bulbapedia's own words were found.
- `berry` on Hopo: no growth or taste value.
- The 60 Conquest-only abilities have a name and no description.

### Not shipped

Bulbapedia's wording of the Super Contest Show effects, reverse combos, and PokeAPI's `growth_time` and `max_harvest` as given.

Size: about 15 kB compressed, from ticket 017's measured parts (contests 11 kB, berries 3 kB) plus the Hyper, curry and farm rows, which are estimated.

## Handoff

Branch `t3/later-contest-berry-shape`, work at `1b49dcb`. Stopped at the 200k context limit, after council round 1 of 5 and its fixes.

Done: two grilling rounds (stand-in, shared understanding reached, nothing needs the user), the draft answer, the report, the `CONTEXT.md` terms, and all round 1 fixes.

Left, in order:

1. Optional check: do the wiki pages for Kee and Maranga Berry mention Brilliant Diamond and Shining Pearl? The grep for it failed. Bulbapedia's `Berry` page says 67 Berries in that game with both included. Gemini doubts it.
2. Council round 2, both seats, on the whole work (a new council after a handoff). GPT was skipped at 17 Copilot credits.
3. Add its result to the report's Audit section.
4. Rename `## Draft answer` to `## Answer`, delete this section, commit, push, and return `DONE`.

Round 1 verdicts: Claude 7, Gemini 6, both DISAPPROVE. Fixed but not re-checked: Kee and Maranga smoothness and flavors (both seats, blocking), and the limitations list without the markers (Gemini, blocking). Minor problems are fixed; none was declined.

Return with `DONE`:

- Decision line: `- [How later contest values and per-game berry values ship](./tickets/022-later-contest-berry-shape.md): each contest system gets its own block on a move; berry growth and taste are rows that name their games, with growth in total hours, which fixes Kee and Maranga; 33 Hyper berries become items; holes are markers.`
- Surfaced: Cooking data (Pokéblock, Poffin, Poké Puff, curry, sandwich and donut recipes and effects, key ingredients) and the other Mega Dimension items pkdex lacks | research | no blocker

Read first: this ticket, [the report](../assets/022-later-contest-berry-shape-report.md), [the findings](../assets/017-later-contest-berry-values.md).
