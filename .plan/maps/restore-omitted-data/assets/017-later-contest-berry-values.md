# Later contest values, berry values by game, Conquest-only ability text

Researched 2026-12-27. Counts and sizes come from scripts over the fetched pages; sizes are compact JSON of the raw values, gzip level 9, without pkdex record framing.

## Summary

| Gap | Source | Result |
| --- | --- | --- |
| Contest values, Omega Ruby and Alpha Sapphire (ORAS) | Bulbapedia move pages | Found, all 621 moves of Generations 1 to 6 |
| Contest values, Brilliant Diamond and Shining Pearl (BDSP) | Bulbapedia `Super Contest Show` | Found, 512 moves |
| Berry values by game | Bulbapedia berry pages | Found for Gen 3, Gen 4, XY, ORAS, Gen 7, BDSP, Legends: Arceus harvests and Z-A flavours. Some holes, listed below |
| Text for the 60 Conquest-only abilities | none | Cannot be had from the sources checked |

## Licence

Bulbapedia's text is CC BY-NC-SA 2.5. ADR 0005 already allows numbers and rules read through its API, and the map's Notes allow official game text from it. `robots.txt` asks for 5 seconds between requests; every request here kept that, under the client name `pkdex-data-build`.

## ORAS contest values

- **Where:** the `{{MoveInfobox}}` on each move page: `category6` (contest type, falls back to `category`), `appeal6`, `jam6`, `cdesc6` (the game's effect sentence).
- **Coverage:** 953 move pages have the infobox. 621 have `appeal6`: Gen I 165, II 86, III 103, IV 113, V 92, VI 62. All have a type. No move of Generations 1 to 6 lacks it except the 18 Shadow moves.
- **Type changed in ORAS** for 98 moves (Rain Dance Tough to Beauty), so the shipped `contest.type` is not right for ORAS. The wiki writes both "Beauty" and "Beautiful".
- **Blank jam:** 14 moves leave `jam6` empty. Each shares its effect sentence with moves whose jam is 0. Serebii's ORAS pages show no jam for 13 of them; the Steam Eruption page has no contest block. All 621 moves have a sentence. Defog's infobox puts `|` at the end of the lines instead of the start, so a parser must accept both.
- **Shape:** per move `{type, effect}`, plus an effect table `{appeal, jam, text}`. There are 39 spellings of the sentences, at least 3 of them one-off variants to merge by hand. Each spelling goes with exactly one appeal and jam pair.
- **Size:** 57.6 kB, 6.6 kB gzip, with the sentence repeated on every move. Smaller with a table.
- **Combos:** `Contest combination`, section "Contest Spectaculars", `{{contest-combo}}` rows. The page says the lists come from the game files. 189 pairs over 52 lead moves. A follow-up earns 3 extra hearts. Shape: `combosInto` lists by lead move, as for Ruby and Sapphire; 3 kB, 1 kB gzip.
- **Not checked:** no second source for appeal and type beyond the Serebii pages above.

## BDSP contest values

- **Where:** the table under "Move Effects" on `Super Contest Show`. Rows are effects, columns are base Hype 1, 2 or 3.
- **Coverage:** 512 moves, each once, which matches the page's "There are 512 moves available". BDSP moves have no contest type.
- **Shape:** per move `{effect, hype}` over 17 effects. The groove effect has no fixed hype value (the page gives 1 to 5 by groove).
- **Size:** under 6.6 kB, 3 kB gzip.
- **Text:** the effect wording in the table is not marked as game text, so treat it as Bulbapedia's and write pkdex's own label. No game sentence was looked for elsewhere.
- **Not checked:** one page, no second source. Names were not matched against the shipped BDSP move list.

## Berry values

`{{BerryGrowth}}` on 79 berry pages (12 of them are e-Reader berries with Gen 3 values only). `{{ItemInfobox/FlavorRow}}` and `ZAFlavorRow` give flavours; `ZAFlavorRow` is on 66 pages, 33 ordinary berries and their 33 Hyperspace ("Hyper") forms.

**Shape.** Per berry, a list by game group: `{games, growthHours?, yield?: {min, max}, soilDrain?, flavors?, smoothness?}`. XY adds `water`, `weeds`, `pests`, `mutation?`; Gen 7 has `yield` per island phase; Z-A has `{flavors: {sweet, spicy, sour, bitter, fresh}, levelBoost, calories}`. `size` and `firmness` stay single values.

| Values | Games | Berries |
| --- | --- | --- |
| Hours to fruit, yield | Gen 3 | 43 (plus the 12 e-Reader) |
| Hours to fruit, yield, soil drying | Gen 4 | 64 |
| Yield (`yield5`) | Dream World | 62 |
| Growth: 1.5 times Gen 4 (the `Berry` page and the `BerryGrowth` template); 2 pages set `growth5` | Dream World | as Gen 4 |
| Hours, yield, water, weeds, pests | XY | 67; mutations on 24 |
| Hours, yield | ORAS | 67 |
| Hours, yield at three island phases | Gen 7 | 67 |
| Farm harvest yield, cost, Pokémon to catch (`Jubilife Village`) | Legends: Arceus | two berry harvests |
| Hours, yield | BDSP | 65 growth, 63 yield (Oran and Wiki have none) |
| Flavours, smoothness | Gen 3; "IV/VIII"; three berries "VIII" | 55 (43 plus e-Reader); 64; 3 |
| Sweet, spicy, sour, bitter, fresh, level boost, calories | Z-A | 66 (33 Hyper) |

Size of the growth and flavour rows from the 79 growth pages: 33 kB, 2.9 kB gzip. The 33 Hyper rows are not in that figure.

**Size and firmness.** PokeAPI (BSD-3-Clause) already ships them with no game named. They match `pokeplatinum` on 64 of 64 and `pokeemerald` on 42 of 43 (below). Gen 3 and 4 show them on berry tags; the `Berry` page says Gen 5 removed the tags, and no later per-game values were found.

**What the shipped values are.** PokeAPI's `berries` and `berry_flavors` tables, which pkdex ships without a game, are the Gen 4 and BDSP values: growth time times 4 equals `growth4` (64 of 64) and `growth8` (64 of 64), `max_harvest` equals the top of `yield4` (64 of 64) and `yield8` (62 of 62), soil dryness equals `drain4` (64 of 64), flavours and smoothness equal the "IV/VIII" rows (64 of 64).

**Kee and Maranga are different.** PokeAPI gives them `growth_time` 72, which is Bulbapedia's Gen 7 total (`growth7`), not hours per stage as for the other 64. The shipped `growthTime` of these two is wrong by its own unit. Two more PokeAPI rows (items 2278, 2279) have no English name and were not compared.

**They are wrong for other games.** Gen 3 flavours differ for 22 of 43 berries; 13 of those also differ in smoothness. XY growth differs for 54 of 64, ORAS from XY for all 67, Gen 7 from BDSP for 59 of 65.

**pret check.** `pokeemerald` `src/berry.c` matches Bulbapedia on all 43 Gen 3 berries for growth, yield, flavours and smoothness (no differences). Its size and firmness match PokeAPI for 42; Enigma Berry is a placeholder there. `pokeemerald` has no licence file (already recorded in `NOTICE`).

`pokeplatinum` `res/items/data/*_berry.json` (`berryData`) matches PokeAPI on all 64 Gen 4 berries for size, firmness, hours per stage, soil drain, smoothness, flavours and maximum yield (`baseYield` times 5). No differences. It has no licence file at its top level. A build that reads it adds it to `NOTICE`.

**Holes.**
- Flavours and smoothness for Gen 5, 6 and 7: the rows are labelled "III" and "IV/VIII" only. Do not assume they carry over.
- **No growth values exist** for Sword and Shield ("The growth mechanic has been removed completely") and Scarlet and Violet ("The growth mechanic is once again absent"), both from Bulbapedia `Berry`. Its Let's Go section describes only feeding berries to wild Pokémon, with no planting.
- **Legends: Arceus** has farm harvests, not timed growth: Bulbapedia `Jubilife Village`, section "Farm", gives each harvest's cost, the count range of each berry, and the number of Pokémon to catch before it is ready. Two berry harvests (usual, special). Shape: `{harvest, cost, pokemonToCatch, berries: [{id, min, max, bumper?}]}`; under 1 kB. One source. No flavour values were found for this game on the pages read.
- **Z-A** has flavours only. No page read describes planting berries there.
- **Hopo** has no `BerryGrowth` or flavour row on its page.
- XY, ORAS and Gen 7 values have one source.

## Conquest-only abilities

Cannot be had from what was checked:

- Bulbapedia `List of Abilities in Pokémon Conquest` lists all 60 with an effect column written by editors (the page asks for research on effect amounts), so it is Bulbapedia's writing and stays out. Its English column is the ability's name.
- No Bulbapedia page per ability exists (tried Spirit, Explode, Sprint, Mood Maker), and a search for "Mood Maker" finds only that list and Pokémon pages.
- PokeAPI has names and no prose (ticket 002).
- Serebii may supply numbers only, never text.

For `docs/limitations.md`: the 60 Conquest-only abilities have a name and no description.

## Requests made

Bulbapedia API: searches, the named pages and templates, and batch reads of pages using `MoveInfobox`, `BerryGrowth` and `ZAFlavorRow`. Serebii: `robots.txt` (disallows `/hidden/ranch/` and `/crossword/`) and 15 `attackdex-xy` move pages. pret: `pokeemerald` `src/berry.c` at `master`; `pokeplatinum` file list and 65 item files at `main`; `pokeheartgold` file list (a build would pin commits). PokeAPI: four CSV files at `master`. No page is kept in the repository.
