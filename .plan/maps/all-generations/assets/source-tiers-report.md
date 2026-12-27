# Source tiers and unread files of pinned sources (batch A)

Branch `wayfinder/source-tiers`, from `wayfinder/all-generations-master`. Sources fetched 2026-12-10 into a scratch directory at the pinned commits and read as untrusted data. Ticket [104](../tickets/104-source-trust-tiers-and-unread-files.md).

## A1: trust tiers

- Tiers: `game-data` (zaTextport, pkhex, pkhexWild, xdCode, pret), `curated-database` (pkmn, pokeapi, sprites, showdown, champions), `community-compiled` (none yet), `derived` (`pkdex`: tables, exceptions, curated).
- Cadence: `continuous` (pkmn, pokeapi, sprites), `per-game-update` (showdown, champions, zaTextport, pkhex, pkhexWild), `frozen` (xdCode, pret), `manual` (pkdex).
- Where: `SOURCE_TRUST` in `scripts/pipeline/sourceTrust.ts`; `trust` in `manifests/source-manifest.json`; `Meta.trust` in `meta.json` (additive). A map rather than a field per entry, because `pkmn` is a version map that release tooling compares.
- Enforcement: a type check against `SourceManifest`, and `trustFor` at build time (no tier, unknown tier or cadence, empty or over-long or multi-sentence basis, entry for a missing source). 8 tests in `tests/pipeline/sourceTrust.test.ts`.
- Per value: not stored. Shipped data holds no per-value source. Schema pages name each upstream's tier.
- For later batches: add the source to `SourceManifest` and `SOURCE_TRUST` (see `docs/maintaining.md#tiering-a-source`). Expect `community-compiled` for Almar's, Serebii, dittobase, pokemondb and veekun.

## A2: Z-A move accuracy

`Raw/waza_param_array.json` is a separate file from the move table already read. Its rows (908, 902 distinct ids) carry shot and animation fields and `HitPer`. Over the 340 usable moves, `HitPer` is 100 for 337, 85 for Fire Blast, 95 for Air Slash and 70 for Focus Blast. Against Showdown's mainline accuracy 188 agree and 152 differ, every difference being 100 where mainline is lower or never-miss (Thunder, Blizzard, Fissure 30, Zap Cannon 50, Swords Dance). No sentinel for never-miss exists among usable moves (0 appears on 54 unusable rows). `waza_array.json` has the mainline-style accuracy with 101 for never-miss and 279 of 340 agreeing with Showdown, but it is the older table the earlier ticket rejected. Conclusion: not accuracy. Cross-check at C4 (Serebii Z-A). PP: `did-not-exist` fits in meaning, but the mechanics table has no PP cell, so a governor would be a schema change. Not done.

## A3: Z-A item prices

- `item_data.json`: 535 rows, 310 with `Price` above 0, 160 TMs by `MachineIndex`, Mega Shard prices on held items only. TM rows price 0.
- Join: `tables/za-textport-items.json`, 435 mapped and 35 unmapped (Hyper berries, Seed of Mastery, Canari Bread: Z-A items pkdex lacks). Check `za-textport:item-map`.
- Result (fixture build): `item.price` `no-source` for Mega Dimension 14 to 2 (TM01, TM02); `legends-za` stays 2. 12 balls ship `{ buy }`. Z-A: 12 PokeAPI rows, dump agrees on all 12 buys. No conflict entry.
- `Item.price.sell` is optional. This is a breaking type change, listed under Breaking (API).
- `item.price` is now `version-group` granularity for Mega Dimension.

## A4: XD effects

The file is a list of 218 description strings with a trailing comma (invalid JSON). The extractor keeps `[effect, stat]` for descriptions exactly "harshly lowers foes <stat>" (58, 59, 60, 62, 214), no text. 214 gives Shadow Mist `statChanges: evasion -2`. Effects 58, 60 and 62 are held to the ordinary moves that share them by `xdcode:move-map` (the build still passes). Shadow End is effect 48 ("hit with 25% recoil"), shared with Take Down and Struggle, not read. 215, 216 and 217 name a weather change, screen removal and half-HP loss with recharge, with no structured field.

## A5: pret price tables

Read, not built. In Red and Blue, `prices.asm` gives 97 prices for 100 item constants and `tm_prices.asm` 50 TM prices in thousands. Gold and Crystal `attributes.asm` give 256 entries for 250 labelled items. Emerald is a C table and FireRed a JSON file. Read values equal PokeAPI's: Ultra Ball 1200, Great Ball 600, TM01 3000 and TM02 2000 in Red and Blue. PokeAPI prices 24 items in all, 11 to 12 per group in Generations 2 and 3, so almost all of what the tables hold is new (hundreds of items per game). The work left: an extractor for five formats, an item map per game, and the `BuySource` for the five groups (the type and `scripts/history/itemPrices.ts` are in place). Bag pockets have no history field and were not added.

## Open

- A5 as above; A2 accuracy at C4; PP for Z-A.
- The full offline build could not run (trimmed PokeAPI cache). Checked with the fixture build and `golden --fixtures`. `meta.json` and data file hashes in `build-manifest.json` wait for the next full build. A cached za-textport or XD extract in `.cache` misses the new files and refetches.
