# Implement the distribution layout and notices: decision report

Ticket: [Implement the distribution layout and notices](../tickets/035-distribution-layout.md). Three threads built it (two handoffs). Gate: the wayfinder-runner council audit in single mode, Claude seat only. The Gemini and GPT seats did not run.

## Result

A fresh build now writes the spec 13.2 `data/` tree from `scripts/pipeline/layout.ts`: per-entity files, an `index.json` per type, the four precomputed indexes plus `forme-encounters`, `machines.json`, an empty `renames.json`, `meta.json` and `manifest.json`. Output is minified. `locationAreas` is sharded to `location-areas/{id}.json` and forme encounters to `indexes/forme-encounters/{formeId}.json`. The tree is 11,916 files and 63,994,235 bytes, and a second build is byte-identical. The largest file other than `manifest.json` is `indexes/forme-encounters/magikarp.json` at 570 KB.

Budgets are build errors: 1 MB per file, 100 MB for the tree, reserved stems, and a warning above 20,000 files. The root `NOTICE` and `LICENSE-DATA` are copied into `data/` and checked byte-equal after the write (`checkNotices`). `package.json` has license `MIT AND BSD-3-Clause`, `files` lists both notice files, and the LICENSE holder is `aten.dev`. `data/` is gitignored and removed from the index. The build manifest stays committed.

`npm pack --dry-run` lists 11,985 files, 5,776,557 bytes packed and 64,156,901 bytes unpacked. The root files are LICENSE, LICENSE-DATA, NOTICE, README.md and package.json. `bun test tests` passes 431 tests and `tsc --noEmit` is clean.

## Decisions

1. **`manifest.json` exempt from the 1 MB budget.** The manifest lists every file with a sha256 (spec 13.5) and comes to 1.53 MB for 11.9k files, so it cannot fit the 1 MB limit in spec 13.6. Options: raise the cap, split the manifest, or exempt it. Chosen: `OVER_BUDGET_ALLOWED` in `scripts/pipeline/layout.ts`, one constant. Spec 13.6 says the first real build decides whether an oversize file moves the cap or the layout, and jsDelivr has no per-file limit for npm packages. Made by the implementer, then ruled settled by the master. A follow-up amends the spec text.
2. **`formes/index.json` is an index only.** Spec 13.2 embeds formes in `species/{id}.json` and lists no formes index, but the client contract (014) filters on index fields and the formes index builder already exists. Written as an extra file, no per-forme files. Made by the implementer.
3. **Version-group `region`.** Set only when PokeAPI names exactly one region for the group. Made by the implementer.
4. **Index ordering and chain rows.** Indexes sort by ID. A chain index row takes `name` and `sourceIds` from the root species. Made by the implementer.
5. **Legacy `pokemon` output.** It stays in the data bag and the gate, but the layout drops it. A `src/dex/legacy-data.d.ts` shim keeps `tsc` green. Ticket 036 deletes the legacy steps and `src/dex`. `dist/dex` imports the dropped flat files, so it breaks at runtime until 036. Made by the implementer, accepted as a scheduled item.
6. **Release metadata.** `generatedAt` defaults to the PokeAPI snapshot date so rebuilds stay byte-identical, `dataVersion` to the package version, `schemaVersion` to the `SCHEMA_VERSION` constant (1). `BuildEnv.release` overrides them. Made by the implementer.
7. **Legacy build path.** When a caller passes `env.outputFiles` (tests with stand-in steps), the old flat writer runs and the layout is skipped. Made by the implementer.
8. **Tarball size not in the build report.** Spec 13.6 wants it. The report records file count, unpacked bytes and the largest file. Packed size needs `npm pack`, a slow step that depends on `package.json` `files` and `prepack`, so the build does not run it. Recorded as a gap and surfaced as a follow-up. Made by the implementer, confirmed by the master.
9. **Item count.** The committed manifest has 2,237 `items/*.json` entries, which is 2,236 items plus `items/index.json`. This matches the corrected total from ticket 042. No layout test pins it, because count pinning belongs to the ticket 034 fixtures.
10. **Sprite file encoding (spec 19.2 G2).** Not changed. `sprites/{speciesId}.json` carries the logical content, and the encoding stays open with ticket 032.

## Audit

Council, single mode, Claude seat only. Three rounds.

- Round 1: DISAPPROVE, 6. One blocking problem: the formes index never gains `region`. Rebutted: the existing builder at `scripts/build/indexes.ts:38` already adds it, and this ticket only writes that index.
- Round 2: DISAPPROVE, 7. Three minor problems, no blocking one. The diff excluded the `data/` deletions, and the test, tsc and pack figures were only claims. The main thread re-ran everything and sent the numbers: `git ls-files data` is 0, 431 pass, tsc exit 0, a fresh build wrote 11,916 files, notices are byte-equal, and the pack figures above.
- Round 3: APPROVE, 8. One minor problem: the license expression was not re-checked in the fresh evidence. Checked afterwards: `package.json` line 41 reads `MIT AND BSD-3-Clause`.

Gemini and GPT: not run.

Minor problems declined or rebutted:

- Round 1, no per-forme files: rebutted with spec 13.2, which embeds formes in species files.
- Round 1, borrowed learnset copies unmarked: rebutted. `borrowedFrom` is defined in `scripts/schema/learnset.ts:49` and the learnset builder owns it. The layout passes learnsets through unchanged.
- Round 1, item total not asserted: rebutted with the 2,237 manifest entries (decision 9).
- Round 1, `checkNotices` runs after the write and leaves the tree on failure: declined. The check compares root and on-disk bytes, the build exits non-zero, and `data/` is gitignored and rewritten next build. Clearing the output would not help either, because `cleanStale` only removes the staging directories.
- Round 2, `dist` is broken until ticket 036: declined, a scheduled item outside this ticket's Done list.

## Left for the master

- A task to amend spec 13.5 and 13.6: state the `manifest.json` exemption and the measured 11.9k files, 64 MB and 5.8 MB tarball.
- A task to add the packed tarball size to the build report (spec 13.6).
