# 015: every changed value, @pkmn 0.10.11 to 0.10.15

Method: build offline from one source cache with the old packages ("before") and the new ones ("after"), then diff field by field with `015-output-diff.py`. The old-package build matched the committed hashes except PokeAPI meta, sprites commit and manifest files, so before-to-after holds package changes only. `015-upstream-check.mjs` checks that each changed text value equals the old @pkmn value before and the new one after.

## Packages

| Package | Version | How it is pinned | Reason |
|---|---|---|---|
| `data`, `dex`, `mods`, `sim` | 0.10.15 | exact devDependency | the pin ticket 004 settled |
| `dex-types` | 0.10.15 | `overrides` in `package.json` | not a direct dependency. `data`, `dex` and `mods` ask for `^0.10.15`, so the override states the exact version in `package.json` instead of leaving it to the range and the lockfile |
| `sets` | 6.0.0 | `bun.lock` | has its own version line with no 0.10.15 release; `sim` 0.10.15 asks for `^6.0.0` |
| `streams` | 1.1.0 | `bun.lock` | own version line with no 0.10.15 release; `sim` asks for `^1.1.0` |
| `types` | 5.0.0 | `bun.lock` | own version line with no 0.10.15 release; `sets` and `dex-types` ask for `^5.0.0`. This is the 4 to 5 move |

`PKMN_PACKAGES` in `scripts/pipeline/lockfile.ts` lists all eight, and the build fails when an installed version differs from `bun.lock`.

## Files

Added 1: `abilities/aura-guard.json`. Removed 0.

## Records

| Change | Reason |
|---|---|
| New ability `aura-guard` (num 319, `future`, flag `breakable`); added to `abilities/index.json`; ability count 316 to 317 | @pkmn 0.10.15 adds Aura Guard. The crosswalk row that dropped the PokeAPI-only `aura-guard` row is stale and removed |
| `absol-mega-z` ability magic-bounce to sharpness | upstream @pkmn change |
| `garchomp-mega-z` ability sand-force to levitate | upstream @pkmn change |
| `lucario-mega-z` ability adaptability to aura-guard | upstream @pkmn change |
| `golisopod-mega` ability emergency-exit to tough-claws | upstream @pkmn change |
| `baxcalibur-mega` loses hidden ability ice-body | upstream @pkmn change |
| The five formes above in `species/*.json` and `formes/index.json` | same changes |
| The three Z megas gain `changesFrom` | @pkmn now gives them `changesFrom` and `battleOnly`. Their `revertsTo` rows in `tables/forme-kinds.json` are dropped (the build rejects both); `revertsTo` output is unchanged |
| `black-augurite`, `blank-plate`, `legend-plate`, `peat-block` gain `sourceIds.showdown`, `availability: past`, `effect`, `shortEffect`; first two fields also in `items/index.json` | @pkmn adds the four items with `isNonstandard: "Legends"`, a new value mapped to `past` |

## Effect text: 351 values, all upstream

| Field | abilities | items | moves |
|---|---|---|---|
| `effect` | 20 | 91 | 69 |
| `shortEffect` | 53 | 91 | 27 |

| Class | Values | Reason |
|---|---|---|
| multiply sign only (`x`, `*` to `×`, with spacing) | 282 | upstream typography |
| weather names (Sunny Day to Sun, Rain Dance to Rain, Desolate Land to Intense Sun, Primordial Sea to Heavy Rain, Delta Stream to Strong Winds), with any sign change | 51 | upstream renames |
| new text | 8 | the four new items |
| reworded | 10 | upstream rewrites, below |

Reworded records: `bestow`, `corrosive-gas`, `covet`, `knock-off`, `switcheroo`, `thief`, `trick` (the list of items that cannot be taken or given now names more items, species and Paradox Pokémon; Knock Off and Covet also reword the Sticky Hold and fainting rules), `solar-blade` (weather list reordered, now names Sandstorm and Snow), `upper-hand` (now says a priority physical or special attack).

## Indexes, meta and manifests

- `meta.json`: ability count; package versions. `manifest.json` and `manifests/build-manifest.json`: file hashes.
- `manifests/source-manifest.json`: eight `@pkmn` packages (`sets` 6.0.0, `streams` 1.1.0, `types` 5.0.0). The PokeAPI deploy meta, fetch date and sprites commit also move, because the cache was fetched on 2026-12-05. Every PokeAPI query hash is unchanged, and these three do not alter any record.
- `indexes/`, learnsets, encounters, evolutions, `moves/index.json`, generated client files and `api/pkdex.d.ts`: unchanged.

## Upstream changes that needed code or table edits

| Upstream | Edit | Without it |
|---|---|---|
| move field `realMove` renamed `placeholderFor` | `scripts/build/moves.ts` filter | 16 duplicate Hidden Power moves ship |
| `isNonstandard` `Gigantamax` renamed `Gmax` | species and shared availability mapping | build rejects the value |
| new `isNonstandard` `Legends` | maps to `past` | build rejects the value |
| Z megas gain `battleOnly` | three table rows dropped | build error |
| Aura Guard exists | crosswalk drop row removed | stale row |
| effect wording | three golden records updated | test failures |

Not output changes: `nonGhostTarget` is gone and `tags`, `chloroblastRecoil` and species `placeholderFor` are new in @pkmn; the build reads none of the first three, and species output changed only as listed. Gouging Fire, Raging Bolt, Iron Boulder and Iron Crown still have no Paradox tag, so `tables/paradox-additions.json` stays and its evidence is rechecked.
