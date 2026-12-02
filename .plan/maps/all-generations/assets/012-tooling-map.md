# 012 tooling map: validation and release vs per-version-group history

All paths relative to repo root. Line refs verified in this worktree.

## 1) Gate

Entry: `validate()` in `scripts/checks/gate.ts:85-139`, called from `scripts/pipeline/build.ts:131` (passes `goldenDir: tests/golden`, `schemas`, `entities`, `previous`). Every check collects findings; none stops the others (`gate.ts:81-84`). Finding = `{severity: 'error'|'report', check, message}`; errors block the write, `report` goes only to the build report.

Order and modules:
- exceptions load errors: `gate.ts:88-90` (check `exceptions:<name>`).
- outputs present and non-empty: `gate.ts:91-95` (`outputs`; `emptyAllowed` set).
- Zod schema: `scripts/checks/schema.ts:41-71`, bindings `OUTPUT_SCHEMAS` at `schema.ts:13-33` (NOT in scripts/schema/index.ts). Mode `record` parses each value, `whole` parses the output once. Reports first issue + "(+N more)", caps 20 per output (`schema.ts:35,66`). Output name missing from `OUTPUT_SCHEMAS` is silently unvalidated (`schema.ts:12` comment; `schema.ts:49` skips absent data). Parsed output replaces raw data so keys serialize in schema order.
- Strictness: most records are `.strict()` (e.g. `scripts/schema/world.ts:8,28,34,43,45,54`; `scripts/schema/species.ts:36,65`), so an unknown `history` key fails until the schema adds it.
- Integrity (spec 5.6): `integrityOf` `gate.ts:64-79` -> `scripts/ids/integrity.ts` `checkIntegrity`. Reads species, formes, moves, abilities, items, types, natures, learnsets, evolutions, pokedexes, locations, locationAreas, games, machines, and version groups derived from `rawGames` (`gate.ts:69,75`: versionGroups is just `{id}` from game rows, not the built version-groups output). Skipped entirely unless all tables exist (`gate.ts:67`).
- Core domain: `scripts/checks/core.ts:38-120` (species/forme keys, owner map, num uniqueness, types 19 and multiplier set, natures 25/5 neutral, absent-fields exception, `EXPECTED_FORM_RESOLUTION` pinned counts `core.ts:9-12`, report-only missing effect text).
- Tags: `scripts/checks/tags.ts` (called `gate.ts:114`, exceptions `tags`).
- Step findings: any data output named `*Findings` is appended (`gate.ts:116-119`). This is the extension hook for new history checks.
- Evolutions: `scripts/checks/evolutions.ts` (`gate.ts:120-128`, exceptions `evolution-current-method`, `evolution-prevo`).
- Sources completeness: paged sources non-empty and row count == aggregate (`gate.ts:130-133`).
- Golden: `gate.ts:135` -> section 2.
- Shrink: `gate.ts:136` -> section 3.
- Output-vs-manifest hash and notices: `scripts/checks/output.ts:18-47` (`checkOutput`: each manifest file exists with sha256, no extra files; `checkNotices`).
- Layout budgets: `scripts/pipeline/layout.ts:9-14,175-187`: `MAX_FILE_BYTES` 1,000,000 per file (only `manifest.json` exempt), `MAX_TREE_BYTES` 100,000,000; errors `budget-file`, `budget-tree`. Layout also errors on duplicate path (`layout-path` `layout.ts:68`), bad IDs and reserved stem `index` (`layout.ts:76-77`).

Exceptions: `exceptions/*.json`, one file per check, name = check (`scripts/pipeline/exceptions.ts:98-100` `loadExceptions`, `loadAllExceptions`). Format `{entries:[{key,reason,added YYYY-MM-DD}]}`; unknown fields, dup keys, missing reason are errors (`exceptions.ts:30-65`). `ExceptionSet.allows(key)` marks used (`exceptions.ts:77-81`); `stale()` reports unused entries (`exceptions.ts:88-90`, report-only). Keys are free strings per check, e.g. `<entity>:<id>:<field>` for absent-fields (`core.ts:47`), `<entity>:<delta>` for shrink (`gate.ts:57`). Files present: absent-fields, evolution-prevo, forme-fixed-gender, learnset-battle-only-rows, learnset-cross-check, pokedex-numbering, shrink-acceptance (currently `entries: []`), sprite-gaps, tags, text-redactions.

## 2) Golden records

- Location `tests/golden/<entity>.json`; each is `{ [recordId]: fullRecord }`. 12 files, counts: abilities 5, encounters 8, evolutions 3, formes-index 5, formes 5, items 7, learnsets 3, moves 18, natures 3, pokedexes 2, species 7, types 3 (60 records).
- Gate asserts: `scripts/checks/golden.ts:40-53`. For each entity in `GOLDEN_SOURCES` (`golden.ts:19-35`, 10 entities: species, formes, types, natures, abilities, moves, items, evolutions, encounters, formes-index) it `isDeepStrictEqual`s golden record vs built record; missing id = error `golden:<entity>`. Skips if file or built table missing (`golden.ts:45`).
- Not gate-checked: `learnsets.json` and `pokedexes.json` goldens (fixtures smaller than real tables; unit tests only, `golden.ts:16-17`). Items drop `sprites` (`golden.ts:8-9,28`), formes use pre-learnset `formesBase` (`golden.ts:22`), encounters = merge of locations+locationAreas+games (`golden.ts:30`).
- Consequence: deep-equal means any new optional `history` key on a golden-covered record fails the golden gate until the golden is regenerated; but only these ids are covered.
- Fixture builds: `tests/gate/gate.test.ts`, `tests/gate/pipeline.test.ts`, `scripts/build-fixtures.ts` (CI preview job).

## 3) Shrink rules

- Meaning: per-entity RECORD COUNT drop vs the previous build manifest (`gate.ts:44-61` `checkShrink`). Previous = `manifests/build-manifest.json` `entities` (`scripts/pipeline/manifest.ts:27`). Not file count, not bytes, not per-record field loss.
- Threshold: any decrease. Covered by `--allow-shrink` or exceptions entry `exceptions/shrink-acceptance.json` key `<entity>:<delta>` (e.g. `moves:-3`) (`gate.ts:15,57`). Entities only in new build are not checked; entities missing from the new build count as 0 (`gate.ts:54`).
- Entity names: output names (`build.ts:128`) plus `countExtras` (`build.ts:127`); layout writes its own counts (`layout.ts:54,87`).
- Also: non-failing `count-review` report when any count changes (`build.ts:140-141`).
- Release side: `diffFiles` removedPaths (section 4) is a second, file-level shrink signal; `identical` (all hashes equal except meta/manifest, `diff.ts:8,100`) suppresses a release.

## 4) Bump detector

`scripts/release/bump.ts:41-79` `decideBump`, inputs from `scripts/release.ts:100-175` `cmdPlan`. Baseline = highest plain-semver `v*` tag whose commit has build-manifest (`release/semver.ts:181-185`, `release.ts:30-34`); baseline must hold fingerprint, ids, api report or plan throws (`release.ts:131`). No baseline => all comparisons skipped.

Breaking signals (`bump.ts:51-59`): schemaVersion differs; fingerprint breaking; removed paths; ID removals with no `renames` entry; removed renames entries; API report lost/changed declaration line; changelog "Breaking (schema)" or "(API)" heading. Additive (`bump.ts:60`): fingerprint additive or any new API line. Errors: fingerprint breaking or changelog-breaking-schema without schemaVersion change (`bump.ts:61-62`).

Rule (`bump.ts:65`): pre-1.0 (major==0, `bump.ts:44`): breaking -> minor, else patch (additive is only patch). Post-1.0: breaking -> major, additive -> minor, else patch. `auto` never publishes major (`bump.ts:72-76`); forced input can lower the bump with a warning (`bump.ts:68-71`).

Fingerprint inputs (`release.ts:38-47`, `diff.ts:122-136`): `{schemaVersion, paths, entities}`.
- `schemaVersion` = `SCHEMA_VERSION` constant `scripts/pipeline/build.ts:42` (=1; also meta.json `build.ts:163`, generated client `generate-client.ts:50`).
- `paths` = `pathPattern()` of every manifest file (`diff.ts:14-22`): `species/pikachu.json` -> `species/*.json`; root files and `index.json` literal; `indexes/x.json` literal.
- `entities` = interfaces parsed from `src/records.ts` via `parseRecords`/`resolveFields` (`release.ts:38-47`), kept only if some field has an `@source` tag. Per field `{type: string, optional}`.
- Diff (`diff.ts:140-162`): path removed = breaking, added = additive; record removed breaking / added additive; field removed breaking; field added additive (even if required); type string changed breaking; required->optional breaking; optional->required additive.
- Committed copy `manifests/schema-fingerprint.json`; CI `fingerprint --check` fails if stale (`release.ts:94-97`).
- ID diff (`diff.ts:38-90`) per type: per-ID files via file stems, root single files via object keys / row ids. `presence/{vg}.json` would count as ids of type `presence` (typeOfPath returns dir name, `diff.ts:25-33`).
- API diff `diff.ts:164-172` on `api/pkdex.d.ts` (rendered by `scripts/api-report.ts:11-23`, all tsc declarations of `src/`).

## 5) Generated docs

- `scripts/docs/schema.ts:15-31` `PAGES` (14): species, forme, move, ability, type (root `PokemonType`), nature, item, pokedex, location, location-area, game, version-group, evolution-chain, learnset, meta -> `docs/schema/<file>.md`. Each page renders the interface tree under its `root` from `src/records.ts` (`pageInterfaces`, `expectedPages` `schema.ts:73`). No presence page exists; a new `Presence` root needs a PAGES entry.
- `lintRecords` (`schema.ts:76-81`) -> `lintFields` (`scripts/docs/records.ts:76-90`): every field of every page interface needs exactly one `@source` matching `SOURCE_PATTERN` (`records.ts:19`: `pkmn|pokeapi|derived|curated:<path>`, optional ` > upstream`).
- Generation: `bun run docs:schema`; `bun run docs:regions` rewrites data-derived README regions (`package.json:38-39`; release.yml:118-120).
- Freshness: `bun run docs:check` (`scripts/docs/check.ts:144-155`) runs lintRecords, stale page compare (`expectedPages` vs on-disk), link/anchor check, TS snippet compile (`check.ts:121`, tsc over markdown ts blocks), generated-region markers (`regions.ts` `checkMarkers`). CI `docs` job runs it after a tsc declaration build (`ci.yml:31-35`). `schema.ts:83-101` also has `--check`.

## 6) CI

`.github/workflows/ci.yml`:
- `test` (`ci.yml:12-22`): `bun install --frozen-lockfile`; `bun run typecheck`; `bun test tests`; `bun run release fingerprint --check`.
- `docs` (`ci.yml:24-35`): install; `tsc -p tsconfig.build.json`; `bun run docs:check`.
- `preview` (`ci.yml:38-67`): `bun run build:fixtures` (trimmed fixtures through the real gate), pack tarball and data zip, upload artifacts.
- No CI step runs `bun run build` on real sources, `api-report` freshness, or `checkOutput`.

`.github/workflows/release.yml` (workflow_dispatch + weekly cron `0 6 * * 1`):
- `gates` reuses ci.yml (`release.yml:36-38`); `check` (scheduled only) `bun run release check`.
- `build`: `release lag`; `bun run build` (full gate against live sources, shrink vs committed manifest); `release plan` (bump decision); `apply` version+changelog; `bun run docs:regions`; `bun test tests` + `bun run typecheck` (`:122-126`); `release snapshot` (rewrites fingerprint, ids, api report `:128-130`); pack + smoke test; release commit.
- `smoke` (`:167-185`) installs the tarball and reads data via `scripts/smoke-pack.ts`; `publish` (main only, `:189-250`) pushes tag, npm publish, attest data zip, GitHub Release.
- Failure issue job `:289-300`.

## 7) Blind spots for history data (check -> suggested fix)

1. Fingerprint only sees `src/records.ts` interfaces having a field with `@source` (`release.ts:38-47`). Overlay types, `presence` file records, and `history` map value types that live outside records.ts, or whose fields lack `@source`, are invisible. Check: add a fingerprint entry for every schema in `scripts/schema/*.ts` (or assert each `ENTITY_SCHEMAS` zod type maps to a fingerprinted interface), and a CI test that every interface referenced from a PAGES root is in the fingerprint.
2. Type string compare (`diff.ts:156`). `history?: { [versionGroupId]: HistoryOverlay }` stays the same string when `HistoryOverlay` fields change, and widening a type alias/enum (`type X = 'a'|'b'` adding members, or a new reserved key) leaves the field's string `X` unchanged. Check: have `deriveFingerprint` expand aliases/string-literal unions one level (and index-signature value types), so widening is additive and narrowing breaking; also fingerprint `HistoryOverlay` as its own entity.
3. Reserved keys `unsourced`/`unset` live inside a map keyed by vg id; the vg-key set is data, not type. Nothing diffs allowed keys. Check: gate check that each `history` key is a known version-group id or a reserved key, using `version-groups.json` (note `integrityOf` builds versionGroups only from `rawGames`, `gate.ts:69,75`).
4. API report diff is a set of unique trimmed lines (`diff.ts:165,171`). Duplicate lines in different declarations (a repeated `history?: ...;`, `readonly x: string;`, `}`) collapse, so changing one of two identical lines is invisible, and the `// ===== file =====` header is retained but lines are not tied to it. Check: diff as a multiset or per-file/per-declaration line lists keyed by file header.
5. `OUTPUT_SCHEMAS` omits unbound outputs (`schema.ts:12,49`). The new `presence/{vg}` output has no schema unless added; `versionGroups`/`games` are `.strict()` so new fields `mechanics`, `presenceCoverage`, `granularity`, `heldItemCoverage` fail until added (good), but a new output name just passes unvalidated. Check: a test that every key in `outputFiles` (layout/build) has an `OUTPUT_SCHEMAS` entry or an explicit allowlist.
6. Layout/entity counts: shrink and `count-review` read `manifest.entities`, populated from `outputFiles` + `countExtras` (`build.ts:127-128`) and layout counts (`layout.ts:54,87`). `presence` needs a count entry, else a dropped presence file is not a shrink. History inside records is not counted at all: a build that loses all `history` overlays or entries within a record shrinks nothing. Check: add `countExtras` for total history overlays per entity and per-vg presence row counts, so shrink covers them (exception key `<entity>:<delta>`).
7. Golden gate deep-equals only 7+3+5+... listed records (`golden.ts:19-35,47-50`); records w/o history pass unchanged, and golden has no `history`, presence or `learnsets`/`pokedexes` (not gate-checked, `golden.ts:16-17`). With embedded history, goldens for species/moves/items/abilities/games would fail on first build (fine) but nothing guards `presence/*.json`, `version-groups.json` or `games.json` (versionGroups/games only via encounters merge, `golden.ts:30`; version-groups no golden). Check: add golden files for `presence` (1-2 vgs) and `version-groups`, and add history overlays to at least one record per entity.
8. File cap 1,000,000 bytes/file (`layout.ts:9,183`): species files embed all formes plus history per vg; a high-formes species with 20+ vgs of overlays can cross it. Tree cap 100 MB (`layout.ts:10`). Check: report-level warning at 80% of the file cap with the largest-file stat (`layout.ts:187` already returns `largest`), and fixture test with max-vg history.
9. Pre-1.0 rule: additive optional fields only bump patch (`bump.ts:65`), and `schemaVersion` 1->2 sets `schemaVersionChanged` which is counted as breaking -> pre1 `minor` (`bump.ts:52,65`). Moving to schemaVersion 2 therefore never triggers the major stop, and the client rejects other schemaVersions (`generate-client.ts:50`). Check: a release test asserting that a schemaVersion bump with only additive fields is intentional (changelog "Breaking (schema)" heading is already coupled `bump.ts:62`).
10. Value-level history changes are invisible to bump: changing an overlay value in an existing record only shows in `diffFiles.changed` (`diff.ts:108`), which feeds `identical` and reports, never breaking or additive. Check: optional, a data-diff signal that counts `history` keys removed per record (removed overlay = breaking) in `cmdPlan` using baseline vs new files.
11. ID diff treats `presence/{vg}.json` as ids (type `presence`, `diff.ts:25-33,52`) with removal breaking unless in `renames`; a vg id rename would need `renames.presence`. History keys inside records are not ids at all, so removing/renaming a vg key in a record's `history` is unseen. Check: collect `history` keys per record into the ID lists or a separate breaking signal.
12. `pathPattern` collapses `presence/*.json` (`diff.ts:14-22`): adding presence is a single additive path; adding/removing individual vg files is not distinguished. Covered by ID diff (item 11).
13. CI never runs real `build` or `api-report` freshness (`ci.yml`); `api/pkdex.d.ts` baseline is refreshed only in `release snapshot` (`release.ts:195`), so a PR can change src types with a stale committed report until release. Check: `bun run api-report && git diff --exit-code api/` in the `docs` job.
14. Docs: no PAGES entry for presence; `lintFields` needs exactly one `@source` per field, so `history` and its keys need a source value matching `SOURCE_PATTERN` (`records.ts:19`; `derived` allowed). Check: add page + a `docs:check` test that every interface reachable from a PAGES root, including map value types, is linted.
15. Exceptions are keyed by free strings per check; a typo in a history exceptions key just stays stale (report-only, `exceptions.ts:88-90`). Check: promote stale to error for new history-related exception files.
