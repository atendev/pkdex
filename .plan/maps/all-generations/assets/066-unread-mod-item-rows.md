# Unread item presence rows in gen3rs, gen3frlg and gen5bw1

## What the rows do

Every `Items` `isNonstandard` row in the three `@pkmn/mods` 0.10.15 mods is `"Unobtainable"`: 14 in `gen3rs`, 36 in `gen3frlg`, 10 in `gen5bw1`. `Unobtainable` is present with a mark (`verdictOf`, `scripts/presence/sources.ts`).

Compared with the generation Dex over `Dex.forGen(gen).items.all()` plus the mod's row IDs, reading the mod changes no item between present and absent. It adds a mark to these (the other rows already match the generation value):

| Group | Marks added | `@pkmn` item IDs |
|---|---|---|
| ruby-sapphire | 6 | apicotberry ganlonberry lansatberry petayaberry salacberry starfberry |
| firered-leafgreen | 35 | aguavberry apicotberry figyberry ganlonberry lansatberry liechiberry lightball magoberry petayaberry salacberry starfberry wikiberry brightpowder choiceband deepseascale deepseatooth mentalherb whiteherb cornnberry grepaberry hondewberry kelpsyberry magostberry nomelberry pomegberry qualotberry rabutaberry tamatoberry souldew clawfossil rootfossil diveball premierball scopelens shellbell |
| black-white | 10 | apicotberry custapberry ganlonberry jabocaberry liechiberry micleberry petayaberry rowapberry salacberry souldew |

None of the three mods has an ability `isNonstandard` row.

The upstream Showdown `data/mods/{gen3rs,gen3frlg,gen5bw1}/items.ts` files (58, 146 and 42 lines, master on 2026-12-08) contain no comments, so the criterion behind the flag is undocumented there.

## Checks against other sources

PokeAPI `held_by_pokemon` (fetched 2026-12-08): none of the 51 rows is held by a wild Pokémon in its own game.

### ruby-sapphire (pret/pokeruby `5784633`)

The six berries are held by Battle Tower opponents (`sBattleTowerHeldItems`, `src/battle_tower.c`), and `MOVE_EFFECT_STEAL_ITEM` lets the player's side take them. The theft does not last: `data/maps/BattleTower_BattleRoom/scripts.inc` runs `special LoadPlayerParty` after the battle, which restores the party saved before it. The research subagent reported no map script, item ball, mart, wild held item, Pickup or berry tree source outside debug scripts. **No contradiction.**

### firered-leafgreen (pret/pokefirered `ce6406d`)

- **Link play gives 14 of them.** Pokémon Jump prizes (`sPrizeItems`, `src/pokemon_jump.c`): figy, wiki, mago, aguav. Wonder News (`src/wonder_news.c`) rolls Razz to Nomel or Cheri to Iapapa, which covers those four and pomeg, kelpsy, qualot, hondew, grepa, tamato, cornn, magost, rabuta, nomel. Dodrio Berry Picking has a prize table too (`sPrizeBerryIds`); the subagent traced the ten EV and later berries to its four-player set.
- **Trainer Tower does not give bright powder, white herb, mental herb, choice band or scope lens.** Those IDs sit in `.prize` of later floors, but `GiveChallengePrize` reads only the first floor's (`sTrainerTowerState->data.floors->prize`). The built-in first floors give Up-Grade, Dragon Scale, Metal Coat and King's Rock. An e-Reader set could differ.
- Premier Ball: `src/shop.c` has no bonus ball. Wild Pikachu holds nothing (`species_info.h`).
- Light Ball, Shell Bell, Dive Ball, Deep Sea Scale, Claw Fossil, Soul Dew and Liechi Berry have no reference in map scripts, shared scripts or the shop code. The subagent reported the same for the rest of the non-link items.

### black-white (no decompilation, secondary only)

A research subagent reported Dittobase's Black/White pages calling all ten not obtainable; the main thread did not re-read those. Bulbapedia refused the fetch.

The main thread read Serebii's `itemdex/custapberry.shtml` and `itemdex/souldew.shtml`. Their "Attainable In" grids mark Black and White "Yes". The Soul Dew grid also marks FireRed-LeafGreen "Yes", where pokefirered has no script or shop source, so the grid counts more than in-game acquisition.

## Not checked

Event distribution, Mystery Gift items other than Wonder News, and trade or transfer. These cannot make an item absent, since presence counts transfer-only items as present. They could bear on whether the mark is deserved, which this ticket does not judge beyond `@pkmn`'s label.
