---
type: research
blocked_by: []
claimed_by: wfm-all-generations-master-1796782722
assets: [../assets/074-debut-group-probe.md]
---

# Check the sub-mod formes PokeAPI says debut later

## Question

In six cells a group's own `@pkmn` sub-mod lists a forme as present or unobtainable, but PokeAPI `pokemon_forms.csv` gives the forme a debut group released later in the same generation. The debut-group rule leaves sub-mod groups alone, so these cells keep the mod's verdict:

- `ruby-sapphire`: `deoxys-attack` and `deoxys-defense` (debut firered-leafgreen), `deoxys-speed` (debut emerald), all `unobtainable`.
- `firered-leafgreen`: `deoxys-speed` (debut emerald), `unobtainable`.
- `black-white`: `keldeo-resolute` (debut black-2-white-2), `unobtainable`.
- `sun-moon`: `togedemaru-totem` (debut ultra-sun-ultra-moon), `present`.

For each cell, does the game hold the forme? Check against a pinned pret decompilation or PKHeX where one exists, and PokeAPI or `@pkmn` otherwise, under the 068 citation rule. Say whether each cell needs a cited `presence-unknown.json` entry, a `history-conflicts.json` entry with field `presence`, or nothing.
