---
type: task
blocked_by: [9, 10]
claimed_by: wfm-deepening-master-1798100375
---

# Settle each forme value once, with typed source names

## Question

Found by a one-off quality review of tickets 009 and 010 at `e3ce272`. The claims and line numbers (in `scripts/history/`) come from reading the code only, so check them first. The built data and findings must not change unless a fix to a wrong source name in a finding changes it, and say so if it does.

- `apply()` compares PKHeX and XD rows, then `settleFormes` looks them up again and overwrites, with different ability gates (`compare.ts:379`, `:525`). Build each table layer once and use it for settling and for comparing.
- `formeOverlays.ts:113,139,165` and `settleMoves.ts:256` read source strings to decide gating and precedence. Settle mechanic markers and table rules in the resolver so writers only diff.
- `Settled.source` is a free string. `'legends-arceus pages'` also labels Serebii-only values, `'champions'` covers two origins, and `'unsourced'` is declared twice (`compare.ts:95`, `settleMoves.ts:121`). Use one exported source union and one unsourced constant.
- `compare.ts:194` repeats `sourceOf` but hardcodes `'@pkmn'` where `baseSource` can be `'pokeapi'`. Use `sourceOf`, then check the conflict exceptions.

## Handoff

Branch `t3/settle-forme-values-once`, code at `bd9ad0e` (wip). No audit round yet.

Done: `gameTables` in `compare.ts` reads each table row once; `markFormes`/`markSpecies` settle the mechanics markers; `settleOwn` returns snapshot corrections (new bag key `historySnapshot`); the writer only diffs; `Source` union and `UNSOURCED` in `resolve.ts`; `settleMoves` no longer reads the source string; table comparisons name the settled source; `hiddenAbility.ts` split out. `tsc` clean, `tests/history` 595 pass.

Left, in order:
1. Full `bun test tests`. An earlier run had 12 skips against 1 on ticket 010; check why (likely no built `data/` in this worktree).
2. Before/after `--offline` build from one filled cache copy (main checkout's cache lacks entries, see map Notes): base `90ffb2b` against head. `data/` and manifests must match; `report.json` may differ only in run fields. Watch: `historySnapshot` in `missingValues.ts` counts, `version-groups` mechanics against `mechanicsTable`, overlay key order.
3. Check `exceptions/history-conflicts.json` for reasons naming `@pkmn` on PokeAPI-only formes (ticket bullet 4).
4. `release fingerprint --check`, `docs:check`, `api-report`.
5. `deslop` (base `wayfinder/deepening-master`), then council audit.
6. Decision report to `assets/012-...-report.md`, Timing close, resolution, push.

Decisions to report: markers moved into the resolver, which refines ticket 002's "writers add mechanics markers" (this ticket asks for it). `HistoryInput.mechanics` is now required. Serebii-only values are now labelled `serebii`, and Champions PP is `serebii` or the `champions` mod. File split left to ticket 014, granularity to 013.

Read first: `scripts/history/compare.ts` (from `type SettleInput` down), `scripts/history/formeOverlays.ts`.
