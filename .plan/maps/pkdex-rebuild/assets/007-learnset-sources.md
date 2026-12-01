# Learnset sources: @pkmn vs PokeAPI

Measured 2026-12-01 against @pkmn/dex 0.10.11 and the PokeAPI fetch from [005](./005-full-learnset-fetch.md) (`.temp/learnsets/pokemonmove.json`). Throwaway scripts read `Dex.data.Learnsets` and the 665,810 PokeAPI rows. Names were matched by stripping non-alphanumerics, so ID-crosswalk misses show up as unmatched.

## How @pkmn stores learnsets

- 1,416 non-CAP formes with `num > 0`. 1,152 have their own learnset entry. 264 have none:
  - 123 battle-only formes. `Learnsets.all()` resolves them through `battleOnly`.
  - 34 Gmax and 57 out-of-battle formes resolve through `changesFrom`: Deoxys formes, Origin formes, Shaymin-Sky, the 17 Arceus and 17 Silvally types, Therians, Keldeo-Resolute, Genesect drives, Hoopa-Unbound, Oricorio styles and Ogerpon masks.
  - The rest are cosmetic (Vivillon, Alcremie, Minior colours, Deerling seasons and others), plus the three Z-A megas with no `battleOnly`.
- Delta-only formes: Rotom appliances, the Pikachu caps (1 move each), the Necrozma fusions, and Zacian and Zamazenta Crowned store only 1 or 2 of their own moves and get the rest through `changesFrom`. Regional and alternate formes store complete lists: raichu-alola 102, meowstic-f 88, urshifu-rapid-strike 72.
- Source letters across all gens: M 175,487 · L 70,310 · T 38,477 · E 16,142 · V 15,150 · S 5,404 · D 702 · R 64. Gen 9 only: M 39,931 · L 13,699 · E 1,823 · S 580 · R 12. Gen 9 has no T.
- `R` marks signature moves that come with a forme change, for example `rotomheat:overheat` and `zaciancrowned:behemothblade`. `D` is Gen 5 Dream World. Today's build decodes `E` as event, `R` as reminder and `D` as form-change. That is the bug the map already lists.
- 552 learnset entries carry `eventData`. 203 are `eventOnly`.
- Egg moves sit on the first stage only. 2 of 526 evolved formes with a learnset have any `9E` source. `Learnsets.all()` walks the prevo chain.
- Evolution moves: 252 `9L0` sources.

## PokeAPI Gen 9

| Version group | Methods (rows) |
|---|---|
| scarlet-violet | machine 39,409 · level-up 12,917 · egg 1,633 · reminder 300 · form-change 6 · light-ball-egg 1 |
| legends-za | machine 16,625 · level-up 6,956 · reminder 194 · form-change 1 |
| champions | train 19,810 |

- Scarlet and Violet have 228 level-up rows at level 0 and no egg rows on evolved species.
- Mega rows by version group: x-y 1,994 · oras 3,825 · sun-moon 2,960 · usum 3,703 · lgpe 586 · legends-za 5,212 · champions 5,058. legends-za has rows for 98 mega pokemon. 7,150 legends-za rows carry `enhancement_level`.

## Scarlet and Violet agreement

@pkmn Gen 9 sources against PokeAPI `scarlet-violet`, for 793 formes matched by name:

| Measure | Value |
|---|---|
| (forme, move) pairs in both | 43,685 |
| Only in @pkmn | 41: events (`charizard:bellydrum:9S11`), one TM (`dugtrio:scaryface:9M`), and Deoxys, which no PokeAPI name matched |
| Only in PokeAPI | 334: mostly delta-only @pkmn formes, e.g. rotom-heat's full level-up list |
| Level-up level mismatches | 2 |
| Method-set mismatches (level-up, machine, tutor, egg) | 301, not broken down |

31 @pkmn formes matched no PokeAPI name: the Pikachu caps and partners, the Paldean Tauros breeds, the gender formes (`meowsticf`, `indeedeef`, ...), the Necrozma fusions, `rockruffdusk` and others. These are ID crosswalk cases for the Canonical ID scheme ticket.

Takeaway: for Scarlet and Violet the two sources agree on almost every (forme, move) pair. The 334 PokeAPI-only pairs come mostly from how @pkmn stores formes (as deltas resolved at runtime). The 301 method-set mismatches were not broken down, so their cause is open: they may be real conflicts or representation differences (for example @pkmn listing a move under fewer methods). The build cross-check is where they get classified. @pkmn adds events. PokeAPI adds version groups, the method detail @pkmn lacks (reminder, train, Z-A), and levels per version group.
