# Sub-mod later-debut formes: evidence

Run for [Check the sub-mod formes PokeAPI says debut later](../tickets/078-submod-later-debut-formes.md) on 2026-12-08.

## Pins

- `pret/pokeruby` `5784633ce4ef7ade1a7f2d2d0c288e3d5e6cdd7f`
- `pret/pokefirered` `ce6406d8c2eaf46d543c8a2606de0c3cb1951982`
- PKHeX `cd20cbed02fb817663cd52ee711418a5d4563a4c` (the pin 070 uses)
- `@pkmn/mods` 0.10.15

## Findings

| Cell | Shipped | Game holds it | Evidence |
|---|---|---|---|
| ruby-sapphire deoxys-attack, -defense, -speed | unobtainable | no | One `SPECIES_DEOXYS` (`include/constants/species.h:416`) with Normal stats (`src/data/pokemon/base_stats.h:12766-12773`). A search of `src` and `include` for `deoxys` finds no forme table or forme code. One graphics set (`src/data/graphics/pokemon.h:2309-2314`). |
| firered-leafgreen deoxys-speed | unobtainable | no | `sDeoxysBaseStats` is Attack under `FIRERED` and Defense under `LEAFGREEN` (`src/pokemon.c:1640-1662`), read only by `GetDeoxysStat` (`6157-6172`). Graphics are those two sets (`src/data/graphics/pokemon.h:2699-2715`). |
| black-white keldeo-resolute | unobtainable | no | PKHeX `personal_bw` record 647 has form count 1 (byte `0x20`). `personal_b2w2` has 2. |
| sun-moon togedemaru-totem | present | no | PKHeX `personal_sm` record 777 has form count 1. `personal_uu` has 2. |

Cross-checks:

- PKHeX `personal_rs`, `_fr`, `_lg` and `_e` give Deoxys (record 386) the Normal, Attack, Defense and Speed stats in that order. No table gives Ruby-Sapphire a second forme or FireRed-LeafGreen Speed.
- The same form-count read separates the other Totems: Marowak is 2 in `personal_sm` and 3 in `personal_uu`, Ribombee 1 and 2. The `gen7sm` mod marks `marowakalolatotem` and `ribombeetotem` `Future` and has no row for `togedemarutotem`, so it inherits the generation's `present`.
- `PKHeX.Core/Legality/Tables/FormInfo.cs` `HasTotemForm` lists Togedemaru for Generation 7 as a whole and says nothing per game.

## Trial build

The entries in [078-proposed-entries.json](./078-proposed-entries.json) were appended to `exceptions/presence-unknown.json` and `bun run build` run in full (cache of 2026-12-05 plus 8 fetched queries). It passed with 0 errors, so no learnset row blocks an `absent` entry and none is stale. The six formes left their rosters; Deoxys, Keldeo and Togedemaru kept their cells. The edit, `data/` and the manifests were then reverted.
