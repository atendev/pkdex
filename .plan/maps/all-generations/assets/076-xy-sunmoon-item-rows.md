# Unread item presence rows in x-y and sun-moon

Checked 2026-12-09 UTC on `@pkmn/mods` 0.10.15. External sources are in [076-xy-sunmoon-sources.md](./076-xy-sunmoon-sources.md).

## The rows

| Mod | Rows | Effect of reading | `@pkmn` item IDs |
|---|---|---|---|
| `gen6xy` | 19 `Future` | present to absent | altarianite audinite beedrillite blueorb cameruptite diancite galladite glalitite lopunnite metagrossite pidgeotite redorb sablenite salamencite sceptilite sharpedonite slowbronite steelixite swampertite |
| `gen6xy` | 6 `Unobtainable` | mark added | custapberry jabocaberry micleberry rowapberry latiasite latiosite |
| `gen7sm` | 6 `Future` | present to absent | kommoniumz lunaliumz lycaniumz mimikiumz solganiumz ultranecroziumz |

No item outside the rows changes verdict. Among the other mods in `PKMN_MODS`, only the five already in `DEX_MOD_ITEMS` have item rows, so none stays unread after this. Counted from `PKMN_MODS`, rows with `isNonstandard` per group: red-green-japan 0, ruby-sapphire 14, firered-leafgreen 36, platinum 0, black-white 10, x-y 25, sun-moon 6, lets-go 0, champions 250, brilliant-diamond-shining-pearl 206, legends-arceus 0.

## Agreement with the rosters pkdex already ships

All 17 Mega Stones and both orbs name a Mega or Primal forme that `x-y` already reads as absent from the same mod. Checked by reading each item's `megaStone` (or the orb's `itemUser` plus `-Primal`) and running `verdictOf` on that species in `Dex.mod('gen6xy')`: all 19 returned `absent`.

## Checks

- Mega Stones: PKHeX `ItemStorage6XY` lacks them and `ItemStorage6AO` lists them as OR/AS additions.
- Red and Blue Orb: same PKHeX result. PokeAPI has `x-y` flavor text for both, as it does for `heartgold-soulsilver`, `black-white`, `sword-shield` and `legends-arceus`, where the orbs trigger no Primal Reversion. Flavor text therefore does not show that the held item exists in a group.
- Z-Crystals: PKHeX `ItemStorage7SM` lacks them, `ItemStorage7USUM` adds them, and PokeAPI has only `ultra-sun-ultra-moon` text.
- Unobtainable rows: PokeAPI `held_by_pokemon` lists no wild holder in X, Y, Sun or Moon for any of the 31 rows (25 `Future` and 6 `Unobtainable`). No other check was made on the six marks.

## Trial build

Full offline build of e3143d6, with and without `x-y` and `sun-moon` added to `DEX_MOD_ITEMS`, on a cache copied from another session (PokeAPI not refetched). Both pass. Differences:

- `presence/x-y.json`: present 763 to 744, unobtainable 29 to 35.
- `presence/sun-moon.json`: present 1041 to 1035.
- `version-groups.json` (granularity) and `manifest.json`.
- 25 item records lose that group's history overlay (the 19 and 6 now absent).

The change to `scripts/presence/sources.ts` was reverted.

## Found on the way

- The six signature Z-Moves behind those crystals (PokeAPI moves 723 to 728) read present in the `sun-moon` move roster. PokeAPI has no `sun-moon` flavor text for them.
- Red and Blue Orb read absent in `ruby-sapphire`, `heartgold-soulsilver` and `black-white`: `@pkmn` gives them `gen: 6`, while PokeAPI has item game indices from Generation 3 and flavor text for those groups.

## Forme check output

Each `Future` item row of `gen6xy`, its Mega or Primal forme, and `verdictOf` on that forme in `Dex.mod('gen6xy')`:

```
altarianite -> Altaria-Mega: absent
audinite -> Audino-Mega: absent
beedrillite -> Beedrill-Mega: absent
blueorb -> Kyogre-Primal: absent
cameruptite -> Camerupt-Mega: absent
diancite -> Diancie-Mega: absent
galladite -> Gallade-Mega: absent
glalitite -> Glalie-Mega: absent
lopunnite -> Lopunny-Mega: absent
metagrossite -> Metagross-Mega: absent
pidgeotite -> Pidgeot-Mega: absent
redorb -> Groudon-Primal: absent
sablenite -> Sableye-Mega: absent
salamencite -> Salamence-Mega: absent
sceptilite -> Sceptile-Mega: absent
sharpedonite -> Sharpedo-Mega: absent
slowbronite -> Slowbro-Mega: absent
steelixite -> Steelix-Mega: absent
swampertite -> Swampert-Mega: absent
```
