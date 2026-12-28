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
| Constants | 5 Apricorns at once, 3 drinks, 100 steps to mix, flavor cap 63, total cap 100, mildness cap 255, +1 mildness per 100 steps, -10 for an off-flavor, stat boost and penalty numbers | about 15 |
| Taste messages | `{rank, min, max, text{by flavor}}` | 13 |
| Other taste phrases | the page quotes only fragments ("quite weak", "competing", "refreshing aftertaste") | 8 |

Size: about 1.0 kB compressed (3.6 kB raw), without the fragments.

- Mixing and boosting are calculations. Only the values and constants are data.
- The seven Apricorns are already item records.
- The 8 fragments are not whole game strings. No allowed source for the whole strings was found, so the build ticket should drop them or mark the gap.
- The messages were not checked against a second source.
- **Stand price: no number found.** Bulbapedia [Pokéathlon Dome](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9athlon_Dome) (4663514) says only that the price depends on how famous the selling Trainers are. Serebii's HGSS [Pokéathlon](https://www.serebii.net/heartgoldsoulsilver/pokeathlon.shtml) and [Apricorn](https://www.serebii.net/heartgoldsoulsilver/apricorn.shtml) pages give no price. PKHeX works it out in code, which is not on ADR 0005's approved list. pret was not searched for it.
- **Stand drinks: gap.** The same Bulbapedia section says the stand sells five default drinks, one per stat, which change daily. It gives no flavor values for them.

## Poké Beans (Sun, Moon, Ultra Sun, Ultra Moon)

From Bulbapedia [Poké Bean](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Bean) (4604661), [Pokémon Refresh](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Refresh) (4475268) and [Poké Pelago](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9_Pelago) (4678821).

| Part | Shape | Rows |
| --- | --- | --- |
| Beans | `{slug, variety, color?}`: 7 plain, 7 patterned, 1 rainbow | 15 |
| Per variety | `{affection: 3 / 5 / 125, fullness: 102 or 100 by number of bites, plainBeansExchange: 1 / 3 / 7, crateMinutes: 20 / 60 / 120}` | 3 |
| Limits | 255 of each bean; crate capacity 20, 30, 50 by island phase | 4 |
| Other bean numbers | 12 plain beans a day from the café, 7 per Bean Bottle, no exchange at 300 or more plain beans | 3 |
| Species that cannot eat them | species ids (Metapod, Kakuna, Pineco, Silcoon, Cascoon, Shedinja, Spewpa, Cosmoem) | 8 |

Size: about 0.4 kB compressed (1.4 kB raw).

- pkdex has no bean items (`manifests/ids.json` has only `tin-of-beans`). They are not Bag items.
- Colors have no effect, and Bulbapedia says the game never names them. Red, indigo, blue, green, yellow, violet and orange are Bulbapedia's labels (PKHeX's code says LightBlue and Purple), so bean names and slugs built from them are not official. Ticket 027 decides.
- The Poké Bean page gives the Rainbow Bean's affection as "Varies"; the Pokémon Refresh page gives +125. The table uses 125.
- Serebii agrees on 3 and 5 affection and on the crate times. It gives no number for the Rainbow Bean, but its "three beans max it out" fits 125 of 255.
- No in-game description of a bean was found on these pages.

## Size and method

About 1.4 kB compressed for both, without the 8 fragments. Table values were typed or cut from the page wikitext into minimal JSON, then gzip -9. Built records will differ.

## Not covered

The same two pages also hold Poké Pelago's island phases (Pokémon and bean costs, yields) and the Pokémon Refresh points for actions other than beans. These are not food data, were not measured, and no other ticket names them.
