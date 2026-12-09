---
type: task
blocked_by: [013-assemble-the-spec, 018-game-view-and-strict-options, 031-per-game-evolutions, 032-held-item-coverage, 037-gap-row-check, 038-manual-fill-file]
claimed_by: wfm-all-generations-master-1796798514
assets: []
---

# Finish history docs and the build report

## Question

Add the generated History sections, the `presence` and overlay reference pages, the `docs:check` coverage, the `docs/limitations.md` changes with the side-game inferred-fields table, and every build report item, including re-measured difference counts, the largest history files, the list of every missing value and the marker bytes. The overlay page covers the missing marker and the manual fill file. Confirm the sizes on a full local build. Read [spec.md](../spec.md) section 3.1, 3.2, 10.3 and 12.5.

## Handoff

Branch `t3/history-docs-and-report-2` (from e1208d3), pushed after this commit. Audit round 0. Context hit 150k on the second thread too, so keep reads small. `node_modules` symlink exists (untracked).

**Done (2 commits):**
- `scripts/docs/historyPages.ts` (new): `historySection`, `overlayIntro`, `presenceIntro`. `scripts/docs/schema.ts`: `SchemaPage` gets optional `root`, `kind`, `historyNotes`, `intro`; new PAGES `presence` and `overlay`; History section on species, forme, move, ability, item, type pages. `scripts/release.ts` fingerprint skips rootless pages (`fingerprint --check` passes). `docs/schema/*.md` regenerated; `docs/schema/README.md` links the two new pages.
- Full local build done once: `bun run scripts/index.ts --out <scratch>/build/data --cache <scratch>/build/cache --allow-shrink` took about 2 min and fetched fine. Tree 72,696,437 bytes, 12,002 files. Output at `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-633ba3c9-ee102e2b92159b68/bf1d96b2-942f-41fb-9fd0-1bf0fd52ae30/scratchpad/build/data`, report in `.cache/reports/report.md` (gitignored). Re-run if the scratch is gone (cache is in the same scratch folder).

**Left, in order:**
1. `docs/limitations.md`: drop "There are no per-generation values" (line 7, say history exists and link `docs/schema/overlay.md`); add a `## Side-game inferred fields` section (anchor `#side-game-inferred-fields` is already linked from overlay.md) with a new region `side-game-fields` (add to `REGION_FILES` and `RENDERERS` in `scripts/docs/regions.ts`). Side games: colosseum, xd, lets-go-pikachu-lets-go-eevee, brilliant-diamond-shining-pearl, legends-arceus, legends-za, champions (CONTEXT.md). Data-driven (`granularity` in the built `version-groups.json`), so source it from a checked-in file, for example `tables/side-game-fields.json` written by a small script from a build, or compute from `PKMN_MODS` and the key maps in `scripts/history/versionGroupGranularity.ts`. The build cannot read `.plan/`. Gap report link: only by path if `docs:check` links allow it.
2. Report (`scripts/pipeline/report.ts`, `layout.ts`, `build.ts` ~l.197): ten largest history-bearing files, overlay, difference and presence counts per group, re-measured difference counts (spec Appendix A row 95 baseline: move power 336, flags 321, PP 153, accuracy 144, type 132, category 127, target 38, priority 37; species abilities 1,355, base stats 338, types 85, egg groups 44; Natural Gift 171, Fling 3; item price 291 rows for 24 items), `not-in-sources` coverage and mechanics cells in the missing-values section, with a pure unit-tested helper and a test through the real gate. Marker bytes, every missing value, mapped held items and dropped Minior rows already exist.
3. `docs:check` tests in `tests/docs/`: History section present for each page with `@history` fields, presence and overlay pages exist, lint `history` is `@source derived` and each `@history` field has `@mechanic` (add to `lintFields` in `scripts/docs/records.ts`), `pageInterfaces` follows `Record<string, X>` map value types.
4. Rebuild, then write numbers into the decision report `.plan/maps/all-generations/assets/034-history-docs-and-report-report.md`. Check: `bun test --timeout 30000 tests`, `bun run typecheck`, `bun run release fingerprint --check`, `node_modules/.bin/tsc -p tsconfig.build.json` then `bun run docs:check`. Then council audit, resolution, `wf-time.py close`, return DONE.

Leave the manifest refresh to ticket 069.
