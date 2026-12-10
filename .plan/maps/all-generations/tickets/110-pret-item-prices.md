---
type: task
blocked_by: []
claimed_by:
assets: [../assets/batch-e-report.md, ../assets/source-checklist-2026-12-10.md]
---

# Read the pret item price tables

## Question

Row A5 of [the source checklist](../assets/source-checklist-2026-12-10.md). Can pkdex read the item price tables of pret's pokered, pokegold, pokecrystal, pokeemerald and pokefirered and fill the buy prices PokeAPI lacks for Generations 1 to 3?

## Answer

No. Nothing was built, because the tables give a different quantity from `price.buy` and the source gives only part of what the field needs.

Read at the pinned commits (blobless fetch into a scratch directory, nothing kept in the repository): Red and Blue `data/items/prices.asm` (97 `bcd3` prices by position) and `tm_prices.asm` (50 TM prices in thousands), Gold, Silver and Crystal `data/items/attributes.asm` (256 entries by item id, the first operand of each `item_attribute`), Emerald `src/data/items.h` (the `.price` of each `gItems` entry), FireRed and LeafGreen `src/data/items.json`. All five parse.

- The tables hold an item's base price. `Item.price.buy` is "what a shop charges, absent where the item is not sold".
- Where PokeAPI has a buy price, the table agrees on 25 of 25 rows (Red and Blue 4, Gold and Silver 3, Crystal 3, Emerald 8, FireRed and LeafGreen 7).
- Where PokeAPI has no buy price, the table still has a price: 23 of 23 priced rows (Premier Ball in Emerald and FireRed, TM01 in Gold, Crystal, Emerald and FireRed, TM02 in Emerald and FireRed, Dive Ball in FireRed, and the seven apricorn balls in Gold, Silver and Crystal). The table price is twice PokeAPI's sell price on 34 of the 48 rows that have both. The 14 that differ are Generation 2's seven apricorn balls in Gold and Silver and in Crystal, whose table price equals PokeAPI's sell price.
- Whether a shop sells an item is in other files. In Red and Blue, 36 of the 95 items with a price appear in a shop list (`data/items/marts.asm`, as `script_mart` lists with a different name for TMs). Gold, Silver and Crystal have a mart table plus the bargain shop, rooftop sale and prizes. Emerald, FireRed and LeafGreen have shops in map scripts (hundreds of files).
- Generation 2's tables hold `$9999` on 38 entries (unused items, Town Map, Poké Flute), a placeholder, not a price.

So a buy price from the tables would be wrong for every item no shop sells, and the sold-or-not rule needs five more parsers over files the pins do not read.

## Schema options, for the user

1. Sold items only: add the shop tables (five more extractors, plus the prize and bargain shops) and ship `buy` where a shop sells the item. Partial by nature: an item sold only by a vending machine, a prize counter or a trade has no price.
2. A new field, for example `price.value` (the base price, in Pokédollars), with `buy` and `sell` unchanged. Needs a schema change, the five parsers and a per-game item map (about 100 to 310 items per game), and `value` must not be read as a shop price.
3. `sell` from the tables, as half the base price: not supported, because the project rule is that no sell price is worked out and because Generation 2's apricorn balls break the halving.
4. Use the tables as a check only: compare PokeAPI's 25 buy prices with them in the build. No data added.
5. Leave it (what is shipped now).

Cross-check in the numbers: the prices PokeAPI has agree with the tables everywhere, so nothing PokeAPI says about a sold item is contradicted.

Nothing was added to the repository except the records above. The item maps `tables/pret-items.json` hold held-item numbers only and are unchanged.
