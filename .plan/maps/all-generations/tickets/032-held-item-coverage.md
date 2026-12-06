---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build held item coverage

## Question

Add `tables/held-item-coverage.json`, `heldItemCoverage` on `games.json`, the Colosseum and XD rows and notes, the new `heldItems` doc, the six held item checks, the one-status-per-group check and the Diamond and Pearl facts or goldens. Read [spec.md](../spec.md) section 8 and 12.3, and Appendix A section E.

## Handoff

Branch `t3/held-item-coverage-auto-mode-1`, SHA in the last commit (`wip:` held item coverage build). Tag `wfm-all-generations-032-1796511338`. Audit rounds so far: 0 (council not run yet). `bun install` done in this worktree. Do not run `generate`.

Done and passing (`bun run typecheck` clean, `bun test tests` 748 pass): `tables/held-item-coverage.json` (53 rows, 24/6/23); `scripts/build/heldItems.ts` (table schema, `buildHeldItemCoverage` checks 68, 69, 70 and one status per group, `checkHeldItemRows` check 71, `checkDroppedPokemonRows` check 73, `sortHeldItems`, `gameOrder`); `scripts/build/species.ts` (takes `rawGames`, sorts `heldItems`, check 72 as finding, returns `heldItemFindings` with mapped item and Minior report counts); `encounters.ts` takes `heldItemCoverage`; `held-items` step in `steps.ts`; `tests/build/heldItems.test.ts`; goldens (`encounters.json`, `formes.json` meowth-alola and electivire, `core.test.ts` key list); game fixtures; `docs/schema` and `api/pkdex.d.ts` regenerated.

Left, in order:
1. Schema fingerprint: `bun run release fingerprint` reads `manifests/build-manifest.json`; check whether it needs a real build. The new `games.json` field may not change the paths list, so run `bun run release fingerprint --check` first.
2. Check CONTEXT.md has Wild held item and Held item coverage terms (spec Appendix A row 19 says they exist) and `assets/gaps.md` row 62 exists (it does).
3. Note for the report: shipped rows are 5,451, not 5,424, because Arceus and Silvally type formes copy their parent's rows (27 extra); no check fails. Mention it, or confirm it is the old behaviour.
4. Council audit (round 1), then write `assets/032-held-item-coverage-report.md`, record the resolution in this ticket (delete this section), run the Timing close, commit with `[skip ci]`, push, open the PR to `wayfinder/all-generations-master`.

Read first: `scripts/build/heldItems.ts`, the species.ts diff (`git diff e3f4f2e -- scripts/build/species.ts`), `tests/build/heldItems.test.ts`.
