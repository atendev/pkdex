# Aprijuice and Poké Beans data

Findings for [ticket 028](../tickets/028-aprijuice-pokebean-data.md), checked 2026-12-27.

## Sources and licences

| Source | Licence | What may be taken |
| --- | --- | --- |
| Bulbapedia | CC BY-NC-SA 2.5 | Numbers, official names and game text. Its own writing stays out (map Notes) |
| Serebii [Poké Beans](https://www.serebii.net/sunmoon/pokebeans.shtml) | No licence; approved by [ticket 016](../tickets/016-approved-no-licence-sources.md) | Numbers only, after Bulbapedia |
| pret `pokeheartgold` at `8b64f1e` | No licence; approved by ticket 016 | Numbers only. It reads Aprijuice boosts in `src/pokemon.c`, but the file list and a code search showed no decompiled blender |
| PKHeX at `cd20cbe` | GPL-3.0-or-later | `Aprijuice4.cs` and `ResortSave7.cs` are save layouts, not on ADR 0005's approved list. Not needed |

## Aprijuice (HeartGold and SoulSilver)

From Bulbapedia [Aprijuice](https://bulbapedia.bulbagarden.net/wiki/Aprijuice) (revision 4482308, the Apriblender page).

| Part | Shape | Rows |
| --- | --- | --- |
| Apricorn taste effects | `{item, flavors{}}`: strong +4, weak -2, Black +2 to all, White -2 to all | 7 |
| Flavor to Pokéathlon stat | `{flavor, stat}`: spicy power, sour stamina, dry skill, bitter jump, sweet speed | 5 |
| Constants | 5 Apricorns at once, 3 drinks, 100 steps to mix, flavor cap 63, total cap 100, mildness cap 255, mildness -10, stat boost and penalty numbers | about 15 |
| Taste messages | `{rank, min, max, text{by flavor}}` | 13 |
| Other taste phrases | the page quotes only fragments ("quite weak", "competing", "refreshing aftertaste") | 8 |

Size: about 1.1 kB compressed (3.8 kB raw).

- Mixing and boosting are calculations. Only the values and constants are data.
- The seven Apricorns are already item records.
- The 8 fragments are not whole game strings. No allowed source for the whole strings was found, so the build ticket should drop them or mark the gap.
- The messages were not checked against a second source.
- The price at the Aprijuice stand is not on the page. PKHeX works it out in code from the trainer's fame and the juice's level. It was not looked for elsewhere.

## Poké Beans (Sun, Moon, Ultra Sun, Ultra Moon)

From Bulbapedia [Poké Bean](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Bean) (4604661), [Pokémon Refresh](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Refresh) (4475268) and [Poké Pelago](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Pelago) (4678821).

| Part | Shape | Rows |
| --- | --- | --- |
| Beans | `{slug, variety, color?}`: 7 plain, 7 patterned, 1 rainbow | 15 |
| Per variety | `{affection: 3 / 5 / 125, fullness: 102 or 100 by number of bites, plainBeansExchange: 1 / 3 / 7, crateMinutes: 20 / 60 / 120}` | 3 |
| Limits | 255 of each bean; crate capacity 20, 30, 50 by island phase | 4 |
| Species that cannot eat them | species ids (Metapod, Kakuna, Pineco, Silcoon, Cascoon, Shedinja, Spewpa, Cosmoem) | 8 |

Size: about 0.4 kB compressed (1.4 kB raw).

- pkdex has no bean items (`manifests/ids.json` has only `tin-of-beans`). They are not Bag items.
- Colors have no effect. Bulbapedia names them red, indigo, blue, green, yellow, violet and orange; PKHeX's code says LightBlue and Purple. Use Bulbapedia's.
- Serebii agrees on 3 and 5 affection and on the crate times. It gives no number for the Rainbow Bean, but its "three beans max it out" fits 125 of 255.
- No in-game description of a bean was found on these pages.

## Size and method

About 1.5 kB compressed for both. Table values were typed or cut from the page wikitext into minimal JSON, then gzip -9. Built records will differ.

## Not covered

The same two pages also hold Poké Pelago's island phases (Pokémon and bean costs, yields) and the Pokémon Refresh points for actions other than beans. These are not food data, were not measured, and no other ticket names them.
