# Items the positive-number filter drops

Checked 2026-12-27 against `@pkmn/dex` 0.11.2 (the pinned version) and the `master` branches of Showdown and PokeAPI.

## The filter

`scripts/build/items.ts:57-59`:

```ts
Dex.forGen(9).items.all().filter(i => i.isNonstandard !== 'CAP' && i.num > 0);
```

`@pkmn/dex` has 587 items. Three have a number of 0 or less. The same three are in Showdown's current `data/items.ts`. No item lacks a number.

| Item | Number | Gen 9 status | Removed by | Verdict |
| --- | --- | --- | --- | --- |
| Berserk Gene | 0 | `Past` (standard in Gen 2) | the number test only | **Add** to `items`. An official Gold, Silver and Crystal item. |
| Crucibellite | -1 | `CAP` | the CAP test and the number test | **Keep out** of `items`. Fan-made. Ticket 010 already assigns it to `dex.cap.items`, not built yet. |
| Vile Vial | -2 | `CAP` | the CAP test and the number test | **Keep out** of `items`. Fan-made. Ticket 010 already assigns it to `dex.cap.items`, not built yet. |

So the number test alone drops one item: Berserk Gene.

The list was made by reading every entry of the package's raw item table (`Dex.data.Items`) and keeping those where `num > 0` is false.

## Berserk Gene: what each field can come from

- Name, Gen 2, effect text: `@pkmn`. Effect: "(Gen 2) On switch-in, raises holder's Attack by 2 and confuses it. Single use." No fling data.
- Game text: Bulbapedia's [Berserk Gene](https://bulbapedia.bulbagarden.net/wiki/Berserk_Gene) page quotes the Gold, Silver and Crystal description, "Boosts Attack but causes confusion."
- Price: the same page gives 200 to buy and 100 to sell, and says it cannot legitimately be bought.
- Where found: the same page lists one spot, Cerulean City, at the former Cerulean Cave entrance.
- Wild held: number 152, Mewtwo's second item slot (`tables/pret-items.json`, Gold and Crystal; Silver reads Gold's table). The data is never used, as Mewtwo cannot be met in the wild in these games.
- PokeAPI: no `berserk-gene` row in `items.csv`.

## What adding it takes

1. Let the filter admit number 0. `i.num >= 0` admits only Berserk Gene, as both CAP items are negative.
2. Add a row to `crosswalk/item-pkmn-only.json`, which the build requires for an item PokeAPI lacks. Category `held-items` fits.
3. Replace the two `unmapped` rows in `tables/pret-items.json` with a mapping, so Mewtwo gets its held item in Gold, Silver and Crystal.
4. Update the sentences in `docs/limitations.md` and in the Gold, Silver and Crystal notes of `tables/held-item-coverage.json` that say it has no pkdex item, and the tests and golden files that expect that.
