---
type: task
blocked_by: [035-distribution-layout]
claimed_by: wfm-pkdex-rebuild-master-1796212438
claimed_at: 2026-12-02T14:00:00Z
assets: []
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

## Handoff

Branch `t3/pkdex-client-api-h1` (from `46a44b1`), last commit is the `wip:` commit for the behavior tests. Audit round 0, no council yet. Tag `wfm-pkdex-rebuild-036-1796212438`. `bun install` already done, `.cache/sources` copied, `data/` built (gitignored; `git checkout manifests/build-manifest.json` after any build). Never read `data/` by hand.

**Done**
- Items 1 to 4 committed. `createClient`/`createDex` in `src/client.ts`, `src/index.ts` (jsDelivr), `src/index.node.ts`, `src/exports.ts`, plus `learnsets.ts`, `encounters.ts`, `sprites.ts`, `evolution.ts`. `src/dex` and `src/types` deleted (guard did not hold the command). Legacy build types live in `scripts/build/legacy-types.ts`. `tsconfig.build.json` added. Full `tsc` and the 431 old tests were green after item 4.
- Item 5 part A: `tests/client/fixture.ts` and `tests/client/behavior.test.ts` (58 pass, reader seam). `@pkmn/*` moved to devDependencies, `typescript` added to devDependencies, peer dep dropped (surface in report).
- Smoke run against the real build worked for every namespace.

**Left, in order**
1. (E) `tests/client/default-entry.test.ts`: `src/index.ts` `createDex` with mocked `globalThis.fetch` over `fixtureReader` files, assert the URL is `https://cdn.jsdelivr.net/npm/pkdex@<PACKAGE_VERSION>/data/...`.
2. (B) type tests: `tests/client/consumer.ts` plus a test that runs `node_modules/.bin/tsc --noEmit` on it with `@ts-expect-error` for unknown filter field, empty array, bad sprite request, event method typing.
3. Real-build test `tests/client/real.test.ts` (`skipIf` no `data/`, fail when `PKDEX_REQUIRE_DATA=1`): pikachu learnset default group `scarlet-violet`, machine `tm125` for flamethrower, raichu prevo eggs, sprite URL, `formes.bySource`.
4. (C) declaration report: choice is a `.d.ts` snapshot (no new dependency). `scripts/api-report.ts` runs `tsc -p tsconfig.build.json --emitDeclarationOnly --outDir <tmp>`, concatenates sorted files into `api/pkdex.d.ts`; `package.json` script `api-report`; test compares fresh output to the committed file. Record the choice in the report.
5. (D) packed smoke: `scripts/smoke-pack.ts` and test: `bun run compile`, `npm pack --ignore-scripts`, install tarball in a temp dir, `node` imports `pkdex`, reads one real file (needs built `data/`). Node here is v26; CI matrix (22.12 and LTS) is a later ticket, surface it.
6. Item 6: council single-mode, decision report `.plan/maps/pkdex-rebuild/assets/036-client-api-report.md` (unslop), timing close, resolution in the ticket (delete this section), push, PR to `wayfinder/pkdex-rebuild-master`, return DONE.

**Surface as tickets**: `formes.bySource` indexes forme source IDs only, appearance source IDs are not indexed; stale `package-lock.json` beside `bun.lock`; CI Node matrix and pack smoke on 22.12.

**Read first**: `src/dex.ts`, `tests/client/fixture.ts`, spec 14.10.
