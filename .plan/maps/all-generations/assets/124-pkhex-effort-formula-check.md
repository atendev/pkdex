# PKHeX check of the Legends: Arceus effort level formula (ticket 124)

Read 2026-12-14 from `kwsch/PKHeX` at the pinned commit `cd20cbed02fb817663cd52ee711418a5d4563a4c` (`PKHeX.Core/PKM/PA8.cs`, 735 lines; `PKHeX.Core/PKM/Interfaces/IGanbaru.cs`, 186 lines). Numbers and formulas only, no code kept (ADR 0005). Blob SHA-256: `PA8.cs` aa2b7f44b1b489b75528af5831ff8c5dcfcfcc05f60ad305fdade13963cc3559, `IGanbaru.cs` 28927c2d63dd38b2c0401b364b61719f2aa0baf256ddcadae2c8981aa183a275.

## What `PA8.cs` computes (lines 520-546)

Each stat is `GetGanbaruStat(base, iv, gv, level) + usual stat`, where `iv` is 31 when the stat is hyper trained and the Pokémon's IV otherwise (520-525).

- `GetGanbaruStat` (528-533): `round_half_away_from_zero((sqrt(base) * multiplier + level) / 2.5)`, where `multiplier = GanbaruMultiplier[min(gv + GetBias(iv), TrueMax)]`.
- `GetStatHp` (536-539): `trunc((level / 100 + 1) * base + level)`.
- `GetStat` (541-545): `trunc((level / 50 + 1) * base / 1.5)`, then the nature amplifies it.

HP takes the bonus too (520). The bonus is added after the nature (the nature acts inside `GetStat`). That is the formula in `docs/limitations.md` and on `EffortLevelRules`. The calculated stat is never shipped.

## What the build reads from `IGanbaru.cs`

`decodeGanbaru` run on the real pinned file returns `multiplier [0,2,3,4,7,8,9,14,15,16,25]`, `trueMax 10` and the bias arms 31 to 3, 26 to 2, 20 to 1, 0 to 0. These equal the Bulbapedia numbers, and the build fails if they differ (`buildEffortLevels`). `tests/history/pkhex.test.ts` uses a stand-in written to the same shape, because the file itself is GPL code and is not kept.
