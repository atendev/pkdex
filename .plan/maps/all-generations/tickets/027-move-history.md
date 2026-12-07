---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core, 020-view-missing-fields]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build move history

## Question

Ship overlays for every move history field, effect text included, with side-game `no-source` markers (Legends: Arceus, Z-A and Mega Dimension power, accuracy, PP and effects, and Growth's type in Z-A), `moveCategory` shapes, the simulator devices, Curse's `???` type and their history facts. Add the gap rows it finds. Read [spec.md](../spec.md) section 2.1, 3.1, 4 and 5.

## Handoff

Branch `t3/build-move-history-auto-mode-1` at `d569e02`. Not audited, no council round used.

Done: `buildMoveHistory` and `pkmnMoveEffects` (`scripts/history/moveOverlays.ts`), `moveEffectFields`, the `moves-history` step (the `moves` step now outputs `moveSnapshots`), `OVERLAY_MARKER_FIELDS` in `mechanicTable.ts` (read by `schema/overlay.ts` and `checks/history.ts`), `history` in `MoveSchema`, move goldens. tsc clean, fingerprint current, touched test files pass (last full run failed only the 4 tests fixed since).

Left, in order:
1. Full `bun test tests` (about 2 min, use a 600000 timeout) and `bun run build:fixtures`; its report is in `.cache/preview/reports`.
2. Tests for `pkmnMoveEffects` (mod `secondary` override, `red-green-japan` Blizzard) and an overlay-only marker passing the gate.
3. Move facts in `tests/golden/history-facts.json` (spec 12.4 seeds).
4. Gap rows in `assets/gaps.md`: LA/Z-A/Mega Dimension values, Growth type, `blue-japan` Blizzard and Swift, Emerald/Platinum text splits, and `red-green-japan` Blizzard text still saying 10% while the mod gives 30%.
5. Docs (view types add the overlay-only marker places), spec 10.3 size caps (measure move file sizes).
6. Audit, report, resolution.

Already covered: Curse `unknown` and Bide via `tables/simulator-devices.json`; `moveCategory` by-type comes from `@pkmn`. `historyGranularity` is never written to `version-groups.json`; check which ticket owns it.

Read first: this section, `moveOverlays.ts`. No need to reread `steps.ts`, `compare.ts` or the spec sections 2 to 4 beyond a grep.
