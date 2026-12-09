# Output changes: @pkmn 0.10.15 to 0.11.2

Measured 2026-12-08.

## Method

Two offline full builds on one source cache, before and after the package change, compared value by value with [084-output-diff.py](./084-output-diff.py) (`<before> <after> <relative paths of changed files>`). 18 files differ, one of them new. Both builds passed with no validation error.

The 18: `abilities/special-order.json` (new); `abilities/{commander,stalwart,toxic-boost,index}.json`; `moves/{frost-breath,metal-sound,order-up,rock-slide,screech,steel-wing}.json`; `species/{heatran,tatsugiri}.json`; `formes/index.json`; `indexes/version-groups/champions.json`; `presence/champions.json`; `meta.json`; `manifest.json`. Adds, Changes and Removes below cover them.

The cache is `t3-65c350f5-b7bd526bf3de5f42/.cache/sources`, whose row counts equal the committed `manifests/source-manifest.json`, plus the entries for newer queries from `t3-45f2f258-0aa925fdb6086f3b/.cache/sources`. The latter cache alone fails the build (48 errors on 0.10.15): its learnset pages hold 632,134 rows against 665,810.

## Packages

| Package | Before | After |
|---|---|---|
| `@pkmn/data`, `dex`, `mods`, `sim` (devDependencies), `dex-types` (override) | 0.10.15 | 0.11.2 (published 2026-12-06) |
| `@pkmn/sets` (transitive) | 6.0.0 | 8.0.0 |
| `@pkmn/streams`, `types` (transitive) | 1.1.0, 5.0.0 | unchanged |

The Champions mod is now dated `0.11.2`, `2026-12-06` in `scripts/pipeline/manifest.ts`.

## Adds

- Ability `special-order` (`num` 315, `availability: future`). Its crosswalk drop row was stale and is removed.
- Champions roster, 32 formes: the 23 species of update 1.3.0, `latias-mega`, `latios-mega`, `heatran-mega`, `tatsugiri-droopy`, `tatsugiri-stretchy`, the three Tatsugiri Megas and `greninja-bond`.
- Champions roster, 12 items: Adrenaline Orb, Assault Vest, Choice Band, Choice Specs, Flame Orb, Mirror Herb, Toxic Orb, Weakness Policy, Heatranite, Latiasite, Latiosite, Tatsugirinite.
- Champions roster, 10 moves: Conversion, Conversion 2, Crush Grip, Doodle, Dragon Energy, Luster Purge, Magma Storm, Mist Ball, Order Up, Thunder Cage.
- Champions history, move accuracy: Frost Breath, Metal Sound, Screech and Steel Wing 100, Rock Slide 95.
- Champions history, effect text: Commander, Stalwart, Toxic Boost, Order Up, Rock Slide.

## Changes

- `heatran-mega` abilities: Flash Fire and hidden Flame Body become Water Compaction.
- The three Tatsugiri Megas: Commander and hidden Storm Drain become Special Order.
- `meta.json` and `manifest.json`: package versions, ability count 317 to 318, file hashes.

## Removes

Nothing. No file, record or roster entry goes. The four mega formes lose the old ability values listed above.

## Effects

- The build no longer reports `pokedex:absent-entry`.
- No value outside the Champions group changes, apart from the new ability and the four megas' top-level abilities.
- Learnsets are unchanged. The 23 species still have no Champions learnset (existing gap row from ticket 080).

## Not changed here

- `manifests/`: not regenerated. They were last written at `a22285b`, before later output changes, and this build's cache mixes two fetch dates.
- Version numbers inside `exceptions/history-conflicts.json` and `tables/pokeapi-move-targets.json` reasons stay as dated citations.
- The Champions ability roster reads the Generation 9 value, so Special Order and the seven abilities the Champions mod unmarks (Aura Guard, Dragonize, Eelevate, Fire Mane, Mega Sol, Piercing Drill, Spicy Spray) read absent there. Those seven did so before this change.
