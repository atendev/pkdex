# Champions dex species the roster has as absent

Checked 2026-12-08.

## Answer

The roster is out of date. The PokeAPI `champions` dex is right for all 23. Champions update 1.3.0 (2026-12-02, Regulation M-D) added them, and the pinned `@pkmn/mods` 0.10.15 was published 2026-11-05.

## The 23

grumpig, flygon, zangoose, seviper, kecleon, regirock, regice, registeel, latias, latios, porygon-z, heatran, regigigas, cryogonal, cobalion, terrakion, virizion, regieleki, regidrago, grafaiai, flamigo, dondozo, tatsugiri

## Evidence

1. **The build line.** An offline full build on a copy of a sibling checkout's cache printed `pokedex:absent-entry` with exactly these 23 names.
2. **Dex, fresh.** `https://pokeapi.co/api/v2/pokedex/champions/` returned 200 on 2026-12-08: 254 entries, all 23 among them.
3. **Roster, pinned.** All 23 read `isNonstandard: "Past"` in the 0.10.15 `champions` FormatsData. `verdictOf` (`scripts/presence/sources.ts`) turns that into `absent`, so the code reads its source correctly.
4. **Roster, newer.** In `@pkmn/mods` 0.11.2 (published 2026-12-06) none of the 23 is marked. Read through `Dex.mod` over `@pkmn/dex` 0.10.15, every dex species has a present forme. `championsregmb` in 0.11.2 marks the 23 `Future`, so they were not in the earlier regulation.
5. **Upstream.** Pokémon Showdown's `data/mods/champions/formats-data.ts` lists the 23 as legal. Its commit of 2026-12-02 is "Implement Champions v1.3.0 data".
6. **The game.** [Nintendo Everything's 1.3.0 list](https://nintendoeverything.com/list-of-every-new-pokemon-just-added-to-pokemon-champions-for-1-3-0-update-and-regulation-m-d/) names all 23, plus Greninja (Battle Bond) and Mega Latias, Latios, Heatran and Tatsugiri. This is a press source that credits a social media post, not an official one.

## What else 0.11.2 changes in `champions`

Compared by `isNonstandard` per row, 0.10.15 against 0.11.2:

- Formes: 28 `Past` marks and 4 `Future` marks go. These are the 23 species' base formes, `latias-mega`, `latios-mega`, `heatran-mega`, three Tatsugiri Megas, two other Tatsugiri formes and `greninja-bond`.
- Items: eight `Past` marks go (Adrenaline Orb, Assault Vest, Choice Band, Choice Specs, Flame Orb, Mirror Herb, Toxic Orb, Weakness Policy) and four Mega Stones are added.
- Moves and abilities also change (16 move rows, 4 ability rows).

## Two limits

- PokeAPI's cached learnsets (fetched 2026-12-05 to 2026-12-08) hold `champions` rows for 317 forme names and none for the 23. The 0.11.2 mod has learnsets for all 23, and the 0.10.15 mod for none. The build does not read the mod's Champions learnsets.
- 0.11.2 was not run through the build. Its effect on other version groups is unchecked.

## Found on the way

In today's built `champions` roster, formes of six species the dex does not list read `present`: for example `meloetta-pirouette`, `minior-meteor`, `cramorant-gulping`, `cramorant-gorging`, `eiscue-noice`, `ogerpon-wellspring-tera`, `terapagos-terastal`. The 0.10.15 mod has no FormatsData row for the ones checked (Meloetta-Pirouette, Minior-Meteor, Cramorant-Gulping, Cramorant-Gorging, Eiscue-Noice, Ogerpon Tera, Terapagos-Terastal), so they take the Scarlet-Violet value, while their base formes read `absent`. 0.11.2 does not change this. The species are Meloetta, Minior, Cramorant, Eiscue, Ogerpon and Terapagos.

## Cache note

The sibling cache used for the build is `t3-45f2f258-0aa925fdb6086f3b/.cache/sources` (its `pokedexes` page fetched 2026-12-08T12:37:03Z). The full build on it ended with 48 validation errors (`shrink`, `presence:22-no-learnset-row` in older groups, `encounter-rate-sum`). Their cause was not checked. This ticket changes no code.
