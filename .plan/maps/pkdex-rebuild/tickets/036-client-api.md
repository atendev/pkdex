---
type: task
blocked_by: [035-distribution-layout]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T14:00:00Z
assets: [../assets/036-client-api-report.md]
---

# Implement the createDex client

## Question

Implement the settled rebuild spec for this slice. Read only: spec.md section 14, 7 (`includePrevoEggMoves`), 16.1 (renames following). Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the async `createDex` client: node/default export conditions, file reader and jsDelivr reader plus a custom reader, `get`/`list` for every type, coded `PkdexError`, exact-ID matching, `bySource`, appearance pairs, index-field filters, deep-frozen results, learnsets with `includePrevoEggMoves`, encounters, sprite URLs, evolution helpers, renames following, cache and version check, ESM only with `engines >=22.12`, public API tests, and a committed declaration report (API Extractor `.api.md` or `.d.ts` snapshot, record the choice). Delete the static `Dex` class and the old `src/dex` code it replaces.

Done: the public API tests pass against a fresh build, the declaration report is committed, and the packed-artifact smoke test passes. Update CONTEXT.md only if a term changes. Keep the repo's tests and type check green.

## Carried over from earlier tickets

- Generate the encounter method and condition string unions into the public types (033).
- The legacy `src/dex` client lost its `includeDLC` arg when Pokédexes were rebuilt (045). The new client has no such arg, so just delete the old one.

## Checklist

Branch `t3/pkdex-client-api`. Commit after each item.

- [x] 1. Types, `PkdexError`, readers (file, jsDelivr, custom), export conditions and `package.json`
- [ ] 2. `get`/`list`/`bySource`/filters/freeze/cache/version check for every type
- [ ] 3. Learnsets (`includePrevoEggMoves`), encounters, sprite URLs, evolution helpers, renames following
- [ ] 4. Generated encounter unions, delete `src/dex` (and `legacy-data.d.ts`, static `Dex`), fix `scripts/testing.ts` legacy imports
- [ ] 5. Public API tests on a fresh build, declaration report (record the choice), packed-artifact smoke test
- [ ] 6. Audit and report

## Implementation notes

- `meta.json` carries no sprite commit and the folder/extension table is not in the tree, so the client cannot build sprite URLs from `data/` alone. Decision: `meta.json` gains `sources.sprites` (the sprite commit), and the (set, variant) folder/extension table is compiled into the client from `tables/sprite-vocabulary.json` by a generator.
- Renames file keys are the client namespace names (`species`, `formes`, `moves`, ...). The file ships empty, so nothing else reads it yet.

## Answer

`createDex` is implemented. `src/index.ts` (default, jsDelivr pinned to `PACKAGE_VERSION`) and `src/index.node.ts` (reads the package `data/`) share `createClient`, with a custom reader or base URL through `dataSource`. Every type has `get`/`list`/`bySource` with index-field filters, coded `PkdexError`, renames following, a parsed-file cache (misses included) and the `meta.json` version check. Learnsets support `includePrevoEggMoves`, and encounters, sprite URLs, evolution helpers and machines are in. The old `src/dex` and `src/types` are gone, and the build's old shapes live in `scripts/build/legacy-types.ts`. Sprite URLs use a new `meta.sources.sprites` commit and a generated set/variant table.

The declaration report is a `.d.ts` snapshot, `api/pkdex.d.ts` from `bun run api-report`, guarded by a drift test, with no new dependency. Tests: 504 pass, tsc clean, including 59 reader-seam behavior tests, a mocked-fetch default-entry test, a tsc consumer type test, a real-build test and a packed-tarball smoke test (`PKDEX_REQUIRE_DATA=1` makes the data tests fail instead of skip). Audit: single mode, two rounds, APPROVE 8. List results are fresh arrays of frozen rows (spec line 852), not frozen arrays.

Gaps surfaced: appearance source IDs are not indexed by `formes.bySource`; a stale `package-lock.json` sits beside `bun.lock`; the CI Node matrix (22.12 and LTS) and a pack smoke test there are not set up. `@pkmn/*` and `typescript` moved to `devDependencies` and the peer dependency was dropped.

Timing: wall 21m, active 20m, user 0s, wait 0s, blocked 0s | implement 16m, audit 1m (1 round), fix 1m | tools 144 (6 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 166k | cost $5.73 sonnet-5-5 + $0.03 haiku-5-5
