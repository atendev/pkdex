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

## Answer

None of the six cells' games holds the forme. Each needs a cited `absent` entry in `exceptions/presence-unknown.json`, and no `history-conflicts.json` entry.

- `deoxys-attack`, `deoxys-defense`, `deoxys-speed` in `ruby-sapphire`: `absent`, on `pret/pokeruby`'s closed species, stat and graphics tables.
- `deoxys-speed` in `firered-leafgreen`: `absent`, on `pret/pokefirered`'s Attack and Defense tables only.
- `keldeo-resolute` in `black-white`: `absent`, on PKHeX's Black-White personal table giving Keldeo one form.
- `togedemaru-totem` in `sun-moon`: `absent`, on PKHeX's Sun-Moon personal table giving Togedemaru one form.

**Reason.** The sub-mods are wrong in these cells: `gen3rs`, `gen3frlg` and `gen5bw1` mark a forme the game lacks `Unobtainable`, which means present, and `gen7sm` omits the `Future` row it gives other later Totems. An exception outranks the source verdict. A `history-conflicts.json` `presence` entry only excuses a check while a source's verdict stands, so it would change no cell.

**Excluded.** Extending the debut-group rule to sub-mod groups (074 stands; six cited entries cover the cells). Changing Normal Deoxys, Keldeo or Togedemaru.

Evidence is in the [research notes](../assets/078-submod-later-debut-research.md), and the six entries, tried in a passing full build, are in [078-proposed-entries.json](../assets/078-proposed-entries.json).

Timing: wall 5m, active 4m, user 0s, wait 45s, blocked 0s | setup 3m, audit 1m (1 round) | tools 46 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 137k | cost $1.41 sonnet-5-5 + $0.01 haiku-5-5
