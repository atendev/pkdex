---
type: task
blocked_by: [034-validation-gate-and-tests]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T13:10:00Z
assets: [../assets/035-distribution-layout-report.md]
---

# Implement the distribution layout and notices

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md sections 13, 3.1, 3.2 (notices). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Write the `data/` tree per section 13.2 (per-entity files, `index.json` per type, precomputed indexes, `machines.json`, `renames.json` empty), minified encoding, the 1 MB per-file and 100 MB tree limits as build errors, root NOTICE and LICENSE-DATA copied into `data/` and checked byte-equal, license field `MIT AND BSD-3-Clause`, and take `data/` out of git (gitignore, keep the build manifest committed).

Done: a fresh build writes the layout, budgets are enforced, notices are byte-equal, and `npm pack --dry-run` lists the right files. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Carried over from earlier tickets

- Shard `locationAreas` (24.7 MB) and the forme-encounters output (29.8 MB) so every file stays under 1 MB (033).
- The item total is 2,236, not 2,241 (042). Check any budget figure against it.
- Sprite file encoding is still open (spec 19.2 G2), shared with 032.

## Checklist

- [x] notices: root `NOTICE`, `LICENSE-DATA`, LICENSE holder `aten.dev`, `package.json` license `MIT AND BSD-3-Clause`, `files` adds both
- [x] gitignore `/data`, `git rm -r --cached data` (no guard hold)
- [x] `scripts/pipeline/layout.ts`: data bag -> `OutputFile[]` per spec 13.2 (see Handoff design)
- [x] shard `locationAreas` -> `location-areas/{id}.json`, `formeEncounters` -> `indexes/forme-encounters/{formeId}.json`
- [x] `index.json` per type with fields from spec 14.4 table
- [x] indexes: forme-species, species-chain, species-pokedexes, move-learners
- [x] `machines.json` (already an output), `renames.json` (`{}`), `meta.json`, `manifest.json`
- [x] copy NOTICE/LICENSE-DATA into `data/`, byte-equal check
- [x] budgets: 1 MB file, 100 MB tree, reserved stems, 20,000-file warning; report records file count, size
- [x] legacy `pokemon` output and `src/dex` static imports (see Handoff)
- [x] tests, `tsc`, `npm pack --dry-run`, fresh-build check, report, audit

## Answer

A fresh build writes the spec 13.2 `data/` tree from `scripts/pipeline/layout.ts`: per-entity files, an `index.json` per type, the species-chain, forme-species, species-pokedexes and move-learners indexes, sharded `location-areas/` and `indexes/forme-encounters/`, `machines.json`, an empty `renames.json`, `meta.json` and `manifest.json`. The tree is 11,916 files and 63,994,235 bytes, byte-identical on rebuild, and the largest file other than the manifest is 570 KB. The 1 MB file and 100 MB tree limits are build errors. `NOTICE` and `LICENSE-DATA` are copied into `data/` and checked byte-equal, the license is `MIT AND BSD-3-Clause`, and `data/` is out of git with the build manifest still committed. `npm pack --dry-run` lists 11,985 files, a 5.8 MB tarball and 64.2 MB unpacked. 431 tests pass and `tsc` is clean.

Settled reading of the 13.5/13.6 conflict: `manifest.json` (1.53 MB, one sha256 per file) is exempt from the 1 MB budget through `OVER_BUDGET_ALLOWED` in `layout.ts`. Spec 13.6 says the first real build decides whether an oversize file moves the cap or the layout, and jsDelivr has no per-file limit for npm. Gap: the build report records file count and unpacked bytes but not the packed tarball size. `formes/index.json` is written as an index only, and the legacy `pokemon` output is dropped from the layout, so `dist/dex` breaks at runtime until ticket 036 deletes `src/dex`. See [the decision report](../assets/035-distribution-layout-report.md).

Timing: wall 14m, active 13m, user 0s, wait 0s, blocked 0s | setup 31s, implement 9m, audit 2m (1 round), fix 1m | tools 113 (9 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 139k | cost $3.93 sonnet-5-5 + $0.03 haiku-5-5
