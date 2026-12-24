---
type: task
blocked_by: [170]
claimed_by:
---

# Build the Legends: Arceus style chances, shares, turns and `hpCut`

## Question

[Should Arceus styles carry effect chances and turns?](./170-arceus-style-effect-chances.md) surfaced this. Build what its Answer says.

## Handoff

Branch `t3/arceus-style-chances-hp-cut`, HEAD after this commit. Audit rounds used: 0.

Done: implementation, fixtures refreshed (approved Bulbapedia and Serebii pages; only Struggle changed), goldens, schema docs, API report, limitations, CHANGELOG, tests. Fixture counts equal the ticket 170 rule 5 counts. Vetoes: only the three known. Full tests 1728 pass, 1 fail, since fixed (`tests/schema/overlay.test.ts` rerun passes). `tsc` clean.

Left, in order:
1. `deslop` on `git diff wayfinder/all-generations-master...HEAD` (skip fixtures, docs/schema, api).
2. `council-audit` against ticket 170 `## Answer` (rules 1 to 5).
3. Write `assets/183-build-arceus-style-chances-hp-cut-report.md`, `## Answer`, Timing close, commit, push, PR against `wayfinder/all-generations-master` if the repo uses PRs, return DONE.

Decisions for the report (implementer): `hpCutValue`/`styleValues` live in `scripts/history/arceusNumbers.ts`; `checkArceusStyleValues` in `moveOverlays.ts` is an error finding; `HpCut` fields gained `@source bulbapedia` for docs; a 0% chance is left out; Strong `hpCut` can be vetoed by a Serebii Strong share; Serebii effects cache key bumped to v2, Bulbapedia page extract to v3. The real build was not run, so it refetches those pages.

Files: ticket 170, `scripts/history/arceusNumbers.ts`, `moveOverlays.ts`, `serebiiSource.ts`.
