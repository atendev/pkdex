# Ticket 140 research: effect text, price and sprite of the 26 Hisuian drop materials

Checked 2026-12-23 with the client name `pkdex-data-build`.

## What each source holds

| Source | Effect text | Price | Sprite |
|---|---|---|---|
| PokeAPI (`items.csv` on master, file last changed 2026-07-10 in 0829733a) | none of the 26 ids has a row | same | - |
| PokeAPI/sprites (master `sprites/items`, tree of 3402 entries) | - | - | no file named after any of the 26 ids |
| `@pkmn` | none (ticket 131) | none | - |
| PKHeX | names and item numbers only (tickets 131, 139) | none | not looked at: ADR 0005 allows numbers and ids only |
| Serebii itemdex (hand read, 2 pages: Tumblestone, Sootfoot Root) | game text and crafting use, not taken | the page has the fields and they are empty: "Purchase Price : Sell Price : 0" | copyrighted site image |
| Bulbapedia (API, 3 page requests and `robots.txt`) | crafting uses in prose, and the game's own description | a buy and sell row for all 26 | image from the game, held on Bulbagarden Archives |

## Prices on Bulbapedia

Each page has exactly one `ItemPrice` row for Legends: Arceus. The columns are page title, revision id, buy and sell in Pokédollars. `-` is the page's `N/A`.

| Item | Page | Revision | Buy | Sell |
|---|---|---|---|---|
| `apricorn` | Apricorn (item) | 4541395 | 40 | 10 |
| `ball-of-mud` | Ball of Mud | 4557795 | - | 10 |
| `black-tumblestone` | Black Tumblestone | 4557419 | 80 | 20 |
| `bugwort` | Bugwort | 4557414 | 180 | 45 |
| `caster-fern` | Caster Fern | 4557786 | 140 | 35 |
| `crunchy-salt` | Crunchy Salt | 4688250 | 200 | 50 |
| `dazzling-honey` | Dazzling Honey | 4688254 | 200 | 50 |
| `grit-dust` | Grit Dust | 4561025 | - | 50 |
| `grit-gravel` | Grit Gravel | 4561026 | - | 200 |
| `grit-pebble` | Grit Pebble | 4561027 | - | 800 |
| `grit-rock` | Grit Rock | 4561028 | - | 3000 |
| `hearty-grains` | Hearty Grains | 4688256 | 200 | 50 |
| `iron-chunk` | Iron Chunk | 4557778 | 200 | 50 |
| `kings-leaf` | King's Leaf | 4557382 | 1000 | 250 |
| `medicinal-leek` | Medicinal Leek | 4675523 | 120 | 30 |
| `pep-up-plant` | Pep-Up Plant | 4557798 | 160 | 40 |
| `plump-beans` | Plump Beans | 4688252 | 200 | 50 |
| `pop-pod` | Pop Pod | 4557796 | 400 | 100 |
| `seed-of-mastery` | Seed of Mastery | 4557392 | - | 3000 |
| `sky-tumblestone` | Sky Tumblestone | 4557794 | 100 | 25 |
| `sootfoot-root` | Sootfoot Root | 4468554 | 300 | 75 |
| `spoiled-apricorn` | Spoiled Apricorn | 4541394 | - | 10 |
| `springy-mushroom` | Springy Mushroom | 4689250 | 200 | 50 |
| `tumblestone` | Tumblestone | 4557377 | 60 | 15 |
| `vivichoke` | Vivichoke | 4566359 | 400 | 100 |
| `wood` | Wood | 4469032 | - | 200 |

- 18 rows have both prices and all 18 have buy = 4 x sell. The other 8 have a sell price only.
- The material `apricorn` is on the page "Apricorn (item)". The page "Apricorn" is about the older coloured fruits and has no price.
- Sootfoot Root: the page also says Beni buys it for 100 apiece, and the "Beni" page (revision 4674032) says the same. That is one character's offer at the Wallflower, not the shop sell price of 75. The two do not conflict.
- Seed of Mastery has a second row, for Legends: Z-A: no buy price, sell 750. It is outside this ticket (Z-A item presence and price are separate).
- The three requests were: the 26 item names in one batch (which returned "Apricorn" at revision 4674892, with no `ItemPrice` row, and no page for the curly apostrophe in "King's Leaf"); "King's Leaf", "Beni" and a page that does not exist; and "Apricorn (item)".
- Serebii was sampled, not swept: 2 of its 26 itemdex pages. ADR 0005 (section "Update 2026-12-10: web sources for Legends: Arceus and Z-A (batch C)", bullet "Arceus items") also records its Legends: Arceus item list pages as effect text and locations with nothing numeric that is a pkdex field. The other 24 itemdex pages were not read, so a price on one of them is possible.
- No higher-tier source holds any of these prices, so nothing checks them.

## How the build would take them

- `price` is already `{ buy?, sell? }` and per version group (`Item.history['legends-arceus'].price`). No schema change is needed.
- `BuySource` in `scripts/history/itemPrices.ts` gives a buy price only, so a source that also gives a sell price needs an addition there and in `scripts/history/itemOverlays.ts`.
- 26 titles fit in one API request, but `bulbapediaSource.ts` fetches and caches one page per request, so a first fetch takes 26 requests at 5 seconds each.
