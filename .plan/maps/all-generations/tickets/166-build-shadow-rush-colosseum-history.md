---
type: task
blocked_by: [153]
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/153-shadow-move-colosseum-history-report.md]
---

# Build the Colosseum history of Shadow Rush

## Question

[Decide whether Shadow moves carry a Colosseum history](./153-shadow-move-colosseum-history.md) decided the shape. Build it.

## Handoff

Branch `t3/colosseum-shadow-rush-history-auto`, work at `2a1749f` (wip).

**Done.** The build rules of ticket 153: `shadow-rush` page and extractor, fixture entry, overlay in `scripts/build/shadow.ts` with fail and warn paths, `@history` tags, `shadowMove` overlay schema, checks, granularity, client types, exception removed, history facts, ADR 0005, limitations, spec 9.2, gap row, changelog, maintaining, api report, generated docs. `tsc --noEmit` is clean and `bun test tests` is 1689 pass, 0 fail. `bun run docs:check` fails only on `dist/index.d.ts is missing` (run `tsc -p tsconfig.build.json` first).

**Left, in order.**
1. Read the diff once against ticket 153's "Rules for the build". Unchecked: a test that `applyOverlay` or a client Colosseum view reads 90, the Colosseum move index row carrying power 90, and `bun run build:fixtures` output for `history`, `granularity.move.power` and `move.hpCut`.
2. `docs:regions` check after `tsc -p tsconfig.build.json`.
3. Deslop (base `wayfinder/all-generations-master`), then council audit. No audit round used yet.
4. Decision report at `assets/166-build-shadow-rush-colosseum-history-report.md`, Timing close, `## Answer`, push. No CI run.

**Choices to report.** Both Bulbapedia pages missing or one missing: `effect`/`shortEffect` are still marked. A missing Almar's row is not an error. Shadow history fields are `@history` tags on `ShadowMove`; the key is limited by the record schema.

**Read first.** `assets/153-shadow-move-colosseum-history-report.md`, ticket 153, `scripts/build/shadow.ts`.
