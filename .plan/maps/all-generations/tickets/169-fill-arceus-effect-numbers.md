---
type: task
blocked_by: [141]
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/141-arceus-magnitudes-by-hand-or-new-source-report.md]
---

# Fill Legends: Arceus effect numbers from the per-move pages

## Question

[Fill Arceus effect magnitudes and chances by hand, or approve a new source?](./141-arceus-magnitudes-by-hand-or-new-source.md) decided the sources. Build the fill, and add the status and stat name check to the ADR 0005 update, which mentions only the number check.

Serebii scope (user decision, 2026-12-23): the 153 approved Serebii pages may also veto other numbers and the status or stat an effect names. No other Serebii page is approved.

## Handoff

Branch t3/fill-arceus-effect-numbers, the `wip:` commit. No council round yet (next is round 1). Runner phase: implement.

Done: `scripts/history/arceusNumbers.ts` (block reader, stat stages, veto and gates), batch title reads in `bulbapediaSource.ts`, wiring in `moveOverlays.ts`, `may` on readings, `Serebii.effectRow`, tests in `tests/history/arceusNumbers.test.ts` (pass).

Left, in order:
1. `serebiiSource.ts`: `data.arceus.moveEffects?: SerebiiEffectRow[]` and parser, over `ARCEUS_CRIT_MOVES` pages from `name="legendsdetails"`: "Secondary Effect:" cell (prose, keep only statuses, stats via `statChangesIn`, share percents; 1/3 is 33) and the rate cell ("-- %", "30 %", "Standard: 30 %<br />Strong: 50%"; Standard only). Own cache entry, like `styles`. Type-check errors point here.
2. Fixtures `tests/fixtures/pipeline/{serebii,bulbapedia}.json.gz`: add the new extracts, list extract v3 (`may`). Saved pages (may vanish): /tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-6b844eaa-a42b88c14fbba60f/2f011dea-29e1-47b4-b4ce-d19ed76f7d06/scratchpad/dl/{moves.json (177 Bulbapedia pages, API format),sere/*.html (153)}; fetch.py beside them. `tests/history/bulbapedia.test.ts` lists page ids.
3. Check real yields against ticket 141's table (37 statChanges, 39 ailments, 7 recoil, 4 heal, 3 drain).
4. Docs: `docs/limitations.md` (~line 209), ADR 0005 ticket 141 update (add status and stat name check, say filled), document HP costs 80/50/…, obscured and primed, per-value veto status. Report lists widened status moves. CHANGELOG/api report if tests ask.
5. typecheck, `bun test`, deslop, council, report, Timing, resolution.

Read first: assets/141-…-report.md, arceusNumbers.ts, serebiiSource.ts.
