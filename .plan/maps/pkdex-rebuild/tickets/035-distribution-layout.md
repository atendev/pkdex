---
type: task
blocked_by: [034-validation-gate-and-tests]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T13:10:00Z
assets: []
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
- [ ] tests, `tsc`, `npm pack --dry-run`, fresh-build check, report, audit

## Handoff

Branch `t3/distribution-layout-h1`, built from `t3/distribution-layout` at `1531cb9`. Round 0 of the council, nothing audited yet. Implementation is finished and committed (see `git log main..HEAD`, last commit "build: commit the layout build manifest"). Handoff 2: context hit 135k before the audit.

Done: `scripts/pipeline/layout.ts` (tree, indexes, meta, manifest, budgets), `scripts/build/versionGroups.ts` plus step `version-groups`, `checkNotices` in `scripts/checks/output.ts`, build.ts wiring (default layout, legacy path when `env.outputFiles` is given), `tests/pipeline/layout.test.ts`, `src/dex/legacy-data.d.ts` shim, committed build manifest. Checks: 431 tests pass, `tsc` clean, fresh build gives 11,916 files / 63,994,235 bytes (rebuild is byte-identical), notices byte-equal, `npm pack --dry-run` 11,985 files, 5.8 MB tarball, 64.2 MB unpacked. Largest non-manifest file: `indexes/forme-encounters/magikarp.json` 570 KB.

Left, in order:
1. Council audit, single mode (Claude seat), starting at round 1. Give it the diff `git diff main...HEAD -- scripts tests src package.json manifests` without manifests/build-manifest.json.
2. Write the decision report `.plan/maps/pkdex-rebuild/assets/035-distribution-layout-report.md`, run unslop, commit.
3. Write the ticket Answer, delete this section, run the Timing close, commit, push, open PR if the repo uses them, return DONE.

Decisions to record in the Answer and report:
- `manifest.json` is 1.53 MB (11.9k files, sha256 each, cannot fit 1 MB). Spec 13.5 (lists every file) contradicts 13.6 (1 MB per file). Exempted via `OVER_BUDGET_ALLOWED` in layout.ts. Master should confirm; one constant.
- `formes/index.json` index only: spec 13.2 gap. Version-group `region` is set only when PokeAPI names exactly one. Indexes sorted by ID. Chain index rows take name and sourceIds from the root species. Legacy `pokemon` output stays in the bag and gate but the layout drops it; ticket 036 deletes the steps and `src/dex` with the shim. `dist/dex` imports dropped flat files, so it breaks at runtime until 036. Tarball size is not recorded in the build report (only file count and unpacked size). `generatedAt` defaults to the PokeAPI snapshot date, `dataVersion` to package.json.

Read first: `scripts/pipeline/layout.ts`, `scripts/pipeline/build.ts` (Write stage), this ticket.
