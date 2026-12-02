# 040 pokemon-form partition

Measured on the PokeAPI snapshot in `.cache/sources/` (1,579 `pokemonForms` rows) against `@pkmn/dex` 0.10.11 (pinned in `bun.lock`). Forme set: @pkmn species with `num > 0`, not `CAP`, `Custom` or `Pokestar` (spec 4.3), minus the 37 species whose name is also listed in another species' `cosmeticFormes` (`Minior-Orange`, `Vivillon-Polar`, `Alcremie-Ruby-Cream` and the rest), because `Dex.species.all()` returns those appearances as species too. That leaves 1,379 formes. Exact match: a forme ID, or `toId` of a @pkmn cosmetic forme name (89 appearances). Ticket 029 asserts this partition on its fresh build.

| Group | Rows | Rule |
| --- | ---: | --- |
| Default, exact forme | 1,230 | exact |
| Default, exact appearance (`minior-orange` to `minior-violet`) | 6 | exact |
| Default, existing entries (12 default appearances, Alcremie primary) | 13 | entry |
| Default, Xerneas merge | 1 | new entry |
| Default, inherited via a `pokemon` name that is a forme ID | 13 | inherit |
| Default, inherited via a 029 `pokemon` entry | 80 | inherit |
| Non-default, exact forme | 45 | exact |
| Non-default, exact appearance | 75 | exact |
| Non-default, Alcremie rows: 8 non-default primaries, 54 non-primaries | 62 | entry |
| Non-default, Xerneas merge | 1 | new entry |
| Non-default, `vivillon-poke-ball` appearance | 1 | new entry |
| Non-default, drops | 52 | new entries |
| **Total** | **1,579** | |

Default rows: 1,343 (1,236 exact, 14 by entry, 93 inherited). Non-default: 236 (120 exact, 64 by entry, 52 drops).

## The "180" figure

Ticket 040's question quotes "180 default rows" from the 028 report. That report recorded no method, so the figure cannot be reproduced, and the counts here replace it (master decision). Unresolved rows before this ticket, by exact match against formes plus appearances and the existing crosswalk:

| Forme set | Known IDs | Unresolved default | Unresolved non-default |
| --- | ---: | ---: | ---: |
| All @pkmn species with `num > 0` | 1,469 | 93 | 54 |
| Spec 4.3: minus CAP, Custom, Pokestar | 1,468 | 94 | 54 |
| Standard only (no `isNonstandard`) | 927 | 549 | 115 |

The spec 4.3 row is the one this ticket closes: 94 default rows (93 inherited plus `xerneas-neutral`) and 54 non-default rows (52 drops, `xerneas-active`, `vivillon-poke-ball`).

## Method and scripts

Both scripts are in [040-scripts](./040-scripts/). Run them from the repo root after `bun install`, with the `pokemonForms-page-*.json` file in `.cache/sources/pokeapi/`.

- `bun .plan/maps/pkdex-rebuild/assets/040-scripts/partition.ts` prints the partition above. Set `GROUPS_OUT=<file>` to write the row names of the small groups.
- `bun .plan/maps/pkdex-rebuild/assets/040-scripts/a3.ts` prints the forme-set table.
- `bun .plan/maps/pkdex-rebuild/assets/040-scripts/drops.ts` checks the drop reasons below against @pkmn (output under "Drop evidence").

Snapshot: `pokemonForms-page-3eec776c910bc802.json`, fetched 2026-12-02T05:39:16Z by the build's source fetcher, sha256 `d4f31964bb6aa5f0256f48ed8cefa35c3e78f4cb6bf0a704951ebe67011cfdbc`. A different snapshot can change the counts. Ticket 029 asserts them against its own fetch.

## Drop evidence

`drops.ts` lists, for the spec 4.3 forme set, every @pkmn forme and cosmetic forme of each dropped row's species:

| Species | @pkmn formes | Cosmetic formes |
| --- | --- | --- |
| Koraidon, Miraidon | base only | none |
| Scatterbug, Spewpa | base only | none |
| Mothim | base only | none |
| Pyroar | Pyroar, Pyroar-Mega (no female forme) | none |
| Frillish, Jellicent | base only | none |
| Arceus | base plus 17 type formes, none `???` | none |

No species in the set has the `???` type. So no row among the 52 drops has a forme or appearance to map to.

## Consistency check and the Minior rows

The six default rows `minior-orange` to `minior-violet` match Minior appearances exactly, and `minior-red` resolves through its existing `appearance` entry. Their `pokemon` rows are the seven `minior-<colour>` pokemon (`minior-red` to `minior-violet`), whose names are not forme IDs. The consistency check of spec 5.5 needs each of those seven `pokemon` rows to target `minior`, so ticket 029 writes seven `pokemon` entries for them.

## New crosswalk entries (54, resource `pokemon-form`)

- `merge` rows `xerneas-neutral`, `xerneas-active`, primary `xerneas-neutral`, target `xerneas`.
- `appearance` row `vivillon-poke-ball` → (`vivillon`, `pokeball`).
- `drop`, reason "PokeAPI-only ride build; @pkmn has no build forme (spec 4.3)" (8): `koraidon-limited-build`, `koraidon-sprinting-build`, `koraidon-swimming-build`, `koraidon-gliding-build`, `miraidon-low-power-mode`, `miraidon-drive-mode`, `miraidon-aquatic-mode`, `miraidon-glide-mode`.
- `drop`, reason "PokeAPI-only Vivillon pattern on a pre-evolution; @pkmn lists no Scatterbug or Spewpa appearances (spec 4.3)" (38): `scatterbug-polar`, `scatterbug-tundra`, `scatterbug-continental`, `scatterbug-garden`, `scatterbug-elegant`, `scatterbug-meadow`, `scatterbug-modern`, `scatterbug-marine`, `scatterbug-archipelago`, `scatterbug-high-plains`, `scatterbug-sandstorm`, `scatterbug-river`, `scatterbug-monsoon`, `scatterbug-savanna`, `scatterbug-sun`, `scatterbug-ocean`, `scatterbug-jungle`, `scatterbug-fancy`, `scatterbug-poke-ball`, `spewpa-polar`, `spewpa-tundra`, `spewpa-continental`, `spewpa-garden`, `spewpa-elegant`, `spewpa-meadow`, `spewpa-modern`, `spewpa-marine`, `spewpa-archipelago`, `spewpa-high-plains`, `spewpa-sandstorm`, `spewpa-river`, `spewpa-monsoon`, `spewpa-savanna`, `spewpa-sun`, `spewpa-ocean`, `spewpa-jungle`, `spewpa-fancy`, `spewpa-poke-ball`.
- `drop`, reason "PokeAPI-only cloak row; @pkmn lists no Mothim appearances (spec 4.3)" (2): `mothim-sandy`, `mothim-trash`.
- `drop`, reason "Gender look; @pkmn has no gender forme, and the female look is the forme's `female` sprite variant from its `pokemon` row (spec 9.3)" (3): `pyroar-female`, `frillish-female`, `jellicent-female`.
- `drop`, reason "??? type form; PokeAPI type `unknown` is dropped (spec 5.2) and @pkmn has no Arceus-???" (1): `arceus-unknown`.

## Inherited default rows (93)

Via a `pokemon` row whose name is a forme ID (13): `mothim-plant`, `cherrim-overcast`, `arceus-normal`, `scatterbug-icy-snow`, `spewpa-icy-snow`, `silvally-normal`, `sinistea-phony`, `polteageist-phony`, `gimmighoul-chest`, `koraidon-apex-build`, `miraidon-ultimate-mode`, `poltchageist-counterfeit`, `sinistcha-unremarkable`.

Via a `pokemon` row that needs a 029 `pokemon` crosswalk entry (80; row name equals pokemon name): `deoxys-normal`, `wormadam-plant`, `giratina-altered`, `shaymin-land`, `basculin-red-striped`, `darmanitan-standard`, `frillish-male`, `jellicent-male`, `tornadus-incarnate`, `thundurus-incarnate`, `landorus-incarnate`, `keldeo-ordinary`, `meloetta-aria`, `pyroar-male`, `meowstic-male`, `aegislash-shield`, `pumpkaboo-average`, `gourgeist-average`, `zygarde-50`, `oricorio-baile`, `lycanroc-midday`, `wishiwashi-solo`, `minior-red-meteor`, `mimikyu-disguised`, `toxtricity-amped`, `eiscue-ice`, `indeedee-male`, `morpeko-full-belly`, `urshifu-single-strike`, `basculegion-male`, `enamorus-incarnate`, `oinkologne-male`, `maushold-family-of-four`, `squawkabilly-green-plumage`, `palafin-zero`, `tatsugiri-curly`, `dudunsparce-two-segment`, `meowstic-female`, `raticate-totem-alola`, `pikachu-original-cap`, `pikachu-hoenn-cap`, `pikachu-sinnoh-cap`, `pikachu-unova-cap`, `pikachu-kalos-cap`, `pikachu-alola-cap`, `greninja-battle-bond`, `zygarde-10-power-construct`, `zygarde-50-power-construct`, `minior-orange-meteor`, `minior-yellow-meteor`, `minior-green-meteor`, `minior-blue-meteor`, `minior-indigo-meteor`, `minior-violet-meteor`, `mimikyu-totem-disguised`, `mimikyu-totem-busted`, `pikachu-partner-cap`, `marowak-totem`, `rockruff-own-tempo`, `necrozma-dusk`, `necrozma-dawn`, `pikachu-world-cap`, `darmanitan-galar-standard`, `indeedee-female`, `toxtricity-amped-gmax`, `urshifu-single-strike-gmax`, `basculegion-female`, `tauros-paldea-combat-breed`, `tauros-paldea-blaze-breed`, `tauros-paldea-aqua-breed`, `oinkologne-female`, `maushold-family-of-three`, `squawkabilly-blue-plumage`, `squawkabilly-yellow-plumage`, `squawkabilly-white-plumage`, `ogerpon-wellspring-mask`, `ogerpon-hearthflame-mask`, `ogerpon-cornerstone-mask`, `meowstic-male-mega`, `meowstic-female-mega`.

If 029 drops a `pokemon` row (for example the six `minior-<colour>-meteor` pokemon under spec 4.3), its default form row inherits the drop and its reason.
