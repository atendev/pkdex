# 040 pokemon-form partition

Measured on the PokeAPI snapshot in `.cache/sources/` (1,579 `pokemonForms` rows) against @pkmn `@pkmn/dex` 0.10.x. Forme set: @pkmn species with `num > 0`, not `CAP`, `Custom` or `Pokestar` (1,416 formes, spec 4.3). Exact match: a forme ID, or `toId` of a @pkmn cosmetic forme name (89). Ticket 029 asserts this partition on its fresh build.

| Group | Rows | Rule |
| --- | ---: | --- |
| Default, exact forme | 1,236 | exact |
| Default, existing entries (12 default appearances, Alcremie primary) | 13 | entry |
| Default, Xerneas merge | 1 | new entry |
| Default, inherited via a `pokemon` name that is a forme ID | 13 | inherit |
| Default, inherited via a 029 `pokemon` entry | 80 | inherit |
| Non-default, exact forme | 69 | exact |
| Non-default, exact appearance | 51 | exact |
| Non-default, Alcremie merge non-primaries | 62 | entry |
| Non-default, Xerneas merge | 1 | new entry |
| Non-default, `vivillon-poke-ball` appearance | 1 | new entry |
| Non-default, drops | 52 | new entries |
| **Total** | **1,579** | |

Default rows: 1,343. Non-default: 236. The 028 report's "180 default rows" could not be reproduced; with this forme set the unresolved count before this ticket is 94 default and 54 non-default (148).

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
