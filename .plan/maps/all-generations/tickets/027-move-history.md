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

Branch `t3/build-move-history-auto-mode`. Not audited, no council round used.

Done: `scripts/history/moveOverlays.ts` (`buildMoveHistory`, side-game `no-source` set) and `tests/history/moveOverlays.test.ts`, 7 pass, tsc clean.

Left, in order:
1. `scripts/build/moves.ts`: export one function giving critRatio, flags, effect, shortEffect, statChanges, ailments, drain, recoil, heal, multihit, ohko for a `PkmnMove`; use it in `buildMoves`.
2. `scripts/pipeline/steps.ts`: add a `moves-history` step like `types-history`. Rename the `moves` step output to a snapshot name only if the history step's input needs it (it reads `moves`). `effects` = `loadBase(generation).move(showdown)` with the group's `PKMN_MODS` `Moves` entry laid over it; `resolved` = `history.move`; rosters = `presence`.
3. Markers in overlays fail `history:markers` and `history:schema`, because `Move` fields do not list `Missing` and spec 3.1 puts overlay-only places in view types. Suggest an overlay-only list in `scripts/history/mechanicTable.ts`, read by `scripts/schema/overlay.ts` and `markerFindings` in `scripts/checks/history.ts`; allow `none-in-this-game` on optional history fields.
4. Move facts in `tests/golden/history-facts.json` (spec 12.4 seeds), gap rows (LA/Z-A/Mega Dimension values, Growth type, `blue-japan` Blizzard and Swift, Emerald/Platinum text splits), docs, fingerprint, fixtures. Check size caps in spec 10.3.

Already covered: Curse `unknown` and Bide via `tables/simulator-devices.json`; `moveCategory` by-type comes from `@pkmn` in `resolveHistory`. `historyGranularity` is never written to `version-groups.json`; check which ticket owns it.

Read first: this section, `moveOverlays.ts`, `steps.ts` lines 405-460, `scripts/schema/overlay.ts`. Spec 4, 2.1, 10.1. No need to reread `compare.ts`.
