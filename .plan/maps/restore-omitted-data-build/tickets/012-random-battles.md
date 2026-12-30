---
type: task
blocked_by: [011-competitive-files]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T14:38:33Z
---

# Ship random-battle sets

## Question

28 files in three shapes under `data/competitive/random-battles/` and `data/cap/random-battles/`, `dex.competitive.randomBattles` and the same on `dex.cap`. Draft Factory matchups split into an index and parts of at most 250.

Implements: [How random-battle sets ship](../../restore-omitted-data/tickets/024-random-battle-shape.md), [Package size and loading](../../restore-omitted-data/tickets/014-package-size.md). Read their Answers. Do not reopen them.

## Tests

- `taurospaldea` maps to `tauros-paldea-combat`.
- A typed Hidden Power becomes `{move: 'hidden-power', type}`.
- An unknown `@pkmn` name drops the whole set and lists it in `unmatched`.
- No matchup file passes 1 MB.

## Done when

- [x] All files build from the same commit as the tiers, about 580 KiB compressed.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Random-battle sets ship as 28 files (31 on disk, with the Draft Factory parts) in `data/competitive/random-battles/` and `data/cap/random-battles/`, read with `dex.competitive.randomBattles` and `dex.cap.randomBattles`, from the same Showdown commit as the tiers. No full data build from fresh sources has run. Details: [decision report](../assets/012-random-battles-report.md).
