# Client API decision report

Ticket: Implement the createDex client. Branch `t3/pkdex-client-api-h2`. Audit: single mode (Claude seat only), two rounds. Round 1 DISAPPROVE 6, round 2 APPROVE 8.

## Decisions

**1. How to commit the declaration report.** Options: API Extractor `.api.md`, or a `.d.ts` snapshot. Chosen: a `.d.ts` snapshot. `scripts/api-report.ts` runs `tsc -p tsconfig.build.json --emitDeclarationOnly` into a temp directory, sorts the files, joins them under file headers and writes `api/pkdex.d.ts`. A test fails when a fresh emit differs from the committed file. The package version is masked as `<version>` so a release bump is not an API change. Why: no new dependency, and tsc is already the compiler. Cost: the snapshot covers every `src/` module, internal ones included, so it is noisier than an Extractor report. Made by the implementer. Audit raised the scope wording; the comment was corrected.

**2. Sprite URLs need data the tree lacks.** `meta.json` gains `sources.sprites` (the sprite commit), and the set/variant folder table is compiled into the client from `tables/sprite-vocabulary.json` by `scripts/generate-client.ts` into `src/generated/`. Made by the implementer in items 1 to 3. The real-build test pins the URL to `meta.sources.sprites`.

**3. Dependencies.** `@pkmn/*` and `typescript` moved to `devDependencies`, and the `@pkmn` peer dependency was dropped, since the client never loads `@pkmn` at runtime. Made by the implementer.

**4. Old code.** `src/dex` and `src/types` were deleted as the ticket asked. The build scripts still needed the old shapes, so they moved to `scripts/build/legacy-types.ts`. `scripts/testing.ts` was fixed to match.

**5. Type tests.** Options: a type-test library, or `tsc` over a consumer file. Chosen: `tests/client/consumer.ts` with `@ts-expect-error` lines, run through `tsc` by `tests/client/types.test.ts`. An unused directive fails the test; checked by temporarily breaking one line. No new dependency.

**6. Tests that need `data/`.** The real-build and packed-tarball tests skip when `data/meta.json` is missing, and throw when `PKDEX_REQUIRE_DATA=1`, so CI cannot pass by skipping. The packed test runs `bun run compile`, `npm pack`, installs the tarball in a temp project and loads real data through the `node` entry. Node 26 prints `npm pack --json` as an object keyed by package name, so the script accepts both shapes.

**7. Default entry.** Tested with a mocked `globalThis.fetch` over the fixture tree: URLs start with `https://cdn.jsdelivr.net/npm/pkdex@<PACKAGE_VERSION>/data/`, a 404 is a missing record, a 503 is `load-failed`, and a `dataSource` option replaces the base.

## Audit

Round 1 (6, DISAPPROVE):
1. Blocking, returned arrays are not frozen. **Rebutted.** Spec 14 line 852 says "List results are fresh arrays of frozen records". Each array is a copy and its rows are frozen, so the cache is safe. The seat accepted this in round 2 and downgraded it to minor.
2. Minor, a missing file was never cached, so absent optional files cost a request per call on jsDelivr. **Fixed.** The loader now caches a miss when `cache` is on, and `clearCache` and `cache: false` still re-read. A behavior test covers it.
3. Minor, `legacy-types.ts` not visible in the diff. **Rebutted.** The file exists at HEAD and tsc passes on the whole repo; the patch excluded it on purpose.
4. Minor, the api-report comment overstated its scope. **Fixed.**

Round 2 (8, APPROVE): one minor problem left, the same array-freezing point, accepted as spec behavior. Declined: 1 (spec-defined behavior; the ticket's "deep-frozen" wording is the looser one).

Verification on this branch at the final commit: `bun run typecheck` clean, `bun test tests` 504 pass, 0 fail, packed-tarball test passes.

## Gates skipped

The commit-gate question to the user (the master merges), CI runs (the master runs CI on the merged batch), and the Jev audit (run by the parent).

## Surfaced

- Index appearance source IDs in `formes.bySource`. Today it covers forme source IDs only.
- Drop the stale `package-lock.json` beside `bun.lock`.
- Add a CI Node matrix (22.12 and current LTS) and run the packed smoke test there. Local Node is 26.
