---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1796607065
assets: [../assets/064-ev-yield-partial-past-row-report.md, ../assets/067-terapagos-terastal-ev-yield-report.md]
---

# Check Terapagos-Terastal's current EV yield

## Question

PokeAPI gives Terapagos-Terastal an EV yield that totals 4, above the usual 3. Check it against a cited source and either keep it or record it as a PokeAPI error. Found by [Fix forme EV yield history where a past stat row drops one stat](./064-ev-yield-partial-past-row.md).

## Answer

Keep it. Terapagos-Terastal yields 2 Defense and 2 Special Defense, a total of 4. PokeAPI is right, so there is no source error to record and no data changes.

Evidence, checked 2026-12-08:

- Game data: PKHeX at commit `e5c4bef4b6c375381fccd680f5443a6b251d86d8`, file `PKHeX.Core/Resources/byte/personal/personal_sv` (SHA-256 `0006ca2f5115e03f4bbec663173701b3cf520b8f2571d029e3184f9e2bb2b67f`), the Scarlet and Violet personal table. Entries are 0x50 bytes. The yield is the little-endian 16-bit value at 0x0A, two bits each for HP, Attack, Defense, Speed, Sp. Atk and Sp. Def. Terapagos is entry 1024 (1 Defense), and its form pointer at 0x18 leads to 1422 (Terastal: 2 Defense, 2 Sp. Def, value `0x0820`) and 1423 (Stellar: 3 HP). The same decode gives the known yields of Bulbasaur, Pikachu, Alakazam and Delcatty. Of 1424 entries, 1422 is the only one that totals 4.
- [Pokémon Database, Terapagos](https://pokemondb.net/pokedex/terapagos): Terastal Form "2 Defense, 2 Sp. Def".

Bulbapedia refused the page fetch (403), so it is not cited.

`tests/golden/history-facts.json` now pins the value. The build gate fails with `history:facts` if the shipped yield changes, so an upstream edit to 3 cannot pass unnoticed. No schema or check caps a yield at 3.

Excluded: an exceptions entry or a manual override, since nothing is wrong.

Timing: wall 7m, active 6m, user 0s, wait 41s, blocked 0s | research 1m, implement 3m, audit 1m (1 round) | tools 54 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 118k | cost $1.13 sonnet-5-5 + $0.01 haiku-5-5
