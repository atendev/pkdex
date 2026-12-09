# Champions formes that read present while their base forme is absent

Checked 2026-12-08 on `@pkmn/mods` 0.11.2 and `@pkmn/dex` 0.10.15.

## Answer

Twelve formes. Ten are wrong. Two (Floette) are right, and so is their base forme.

| Forme reading `present` | Battles from (`battleOnly`) | Wrong side |
|---|---|---|
| `meloetta-pirouette` | Meloetta | battle forme |
| `minior-meteor` | Minior | battle forme |
| `cramorant-gulping` | Cramorant | battle forme |
| `cramorant-gorging` | Cramorant | battle forme |
| `eiscue-noice` | Eiscue | battle forme |
| `ogerpon-teal-tera` | Ogerpon | battle forme |
| `ogerpon-wellspring-tera` | Ogerpon-Wellspring (absent) | battle forme |
| `ogerpon-hearthflame-tera` | Ogerpon-Hearthflame (absent) | battle forme |
| `ogerpon-cornerstone-tera` | Ogerpon-Cornerstone (absent) | battle forme |
| `terapagos-terastal` | Terapagos | battle forme |
| `floette-eternal` | not battle-only | neither |
| `floette-mega` | Floette-Eternal (present) | neither |

Because a species is present when any forme is, Meloetta, Minior, Cramorant, Eiscue, Ogerpon and Terapagos also read `present` as species. That is wrong too.

## Why the ten read present

The mod's `champions` FormatsData has a `Past` row for each base forme and no row for the battle formes. Pokémon Showdown's upstream [formats-data.ts](https://github.com/smogon/pokemon-showdown/blob/273d6e76726565894ff34b7f5f494515ad525878/data/mods/champions/formats-data.ts) is the same: it has rows at lines 4260 (`meloetta`), 5203 (`minior`), 5658 (`cramorant`), 5813 (`eiscue`), 6590 (`ogerpon`) and 6640 (`terapagos`), and none for the ten battle formes. A forme with no row inherits Gen 9, where these have no `isNonstandard`, and `verdictOf` (`scripts/presence/sources.ts`) reads that as `present`.

The missing row is not a claim that the game has the forme. Showdown never judges a battle-only forme by its own row for team legality: `sim/team-validator.ts` swaps the set to `species.battleOnly` and validates that forme. A battle-only forme can only be reached from a forme that is in the game.

The game side agrees. `https://pokeapi.co/api/v2/pokedex/champions/`, fetched 2026-12-08 (200, 254 species), has none of the six species. It does have Floette.

## Why Floette is right

The mod gives `floetteeternal` and `floettemega` rows of their own with a tier and no `Past`, and marks plain `floette` `Past`. That is a positive listing. Bulbapedia's Champions list, read through a search summary of [that page](https://bulbapedia.bulbagarden.net/wiki/List_of_Pok%C3%A9mon_in_Pok%C3%A9mon_Champions), says the regular Floette is not available and Eternal Flower Floette is transfer only, with Mega Floette depending on it. `floette-mega` battles from `floette-eternal`, not from `floette`, so its parent is present.

## Method

- [085-scan.ts](./085-scan.ts) runs `createVerdict` on `@pkmn/mods` 0.11.2 over Showdown's whole species list. Output below.
- A second pass ran the same `createVerdict` over the 1378 pkdex forme records of a built dataset (ticket 083's, from a sibling checkout) and gave the same twelve under their pkdex IDs.
- The same scan over every other group but Z-A found no real case. Its Legends: Arceus hits are `unlisted` cells, which read absent.
- The reverse (battle forme absent, base present) gives Gmax formes, `greninja-ash` and `mimikyu-busted-totem`, none of which Champions has been shown to have. They were not checked one by one.

## Limits

- The pkdex IDs come from a dataset built before the 0.11.2 bump. The verdicts do not: both passes read the installed 0.11.2 mod.
- Whether the Tera and Terapagos formes could ever occur in Champions rests on their parents being absent, not on a statement about each forme.
- The full offline build could not run here: the copied cache was fixture sized.
- No official Pokémon Company roster was read.

## Fix, for a task

In `champions`, a battle-only forme with no FormatsData row of its own, which would read `present` or `unobtainable`, reads `absent` when every forme its `battleOnly` names reads `absent`. The rule only demotes. It never turns an `absent` forme `present`, so Gmax formes and others that inherit `Past` stay as they are. `battleOnly` is a string or a list of names; all ten wrong formes have a single name. It must follow `battleOnly`, not the species' base ID, or the three Ogerpon mask Tera formes are judged by the wrong parent. Hand-written `exceptions/presence-unknown.json` entries would work for today's ten but go stale with the next Champions update.

## Scan output

```
@pkmn/mods 0.11.2: 12 formes present with an absent base forme
meloettapirouette battleOnly="Meloetta" parentVerdict=absent
floetteeternal battleOnly=null parentVerdict=-
floettemega battleOnly="Floette-Eternal" parentVerdict=present
miniormeteor battleOnly="Minior" parentVerdict=absent
cramorantgulping battleOnly="Cramorant" parentVerdict=absent
cramorantgorging battleOnly="Cramorant" parentVerdict=absent
eiscuenoice battleOnly="Eiscue" parentVerdict=absent
ogerpontealtera battleOnly="Ogerpon" parentVerdict=absent
ogerponwellspringtera battleOnly="Ogerpon-Wellspring" parentVerdict=absent
ogerponhearthflametera battleOnly="Ogerpon-Hearthflame" parentVerdict=absent
ogerponcornerstonetera battleOnly="Ogerpon-Cornerstone" parentVerdict=absent
terapagosterastal battleOnly="Terapagos" parentVerdict=absent
```
