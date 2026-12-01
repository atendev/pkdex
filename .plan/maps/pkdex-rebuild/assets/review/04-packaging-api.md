# 04: Packaging, distribution and public runtime API

Reviewer scope: package.json, tsconfigs, lockfiles, .npmignore, publish/rebuild workflows, `src/index.ts`, `src/dex/index.ts`, `src/types/*`, `dist/`, `pkdex-0.1.11.tgz`.

Method: `bun run compile`, `tsc --noEmit` on the root config, `tar -tzvf` on the tarball, a fresh consumer in `/tmp` (`npm i ./pkdex-0.1.11.tgz`) run under Node 18.19.0, 18.20.4, 20.9.0, 22.11.0 and 26.13.1, an esbuild browser bundle, a consumer TypeScript check, `gh run list`, `git ls-remote --tags`, `npm view pkdex`. Scratch dirs were removed afterwards.

Headline numbers (Node 26, fresh install of the tgz):

| metric | value |
|---|---|
| tarball (compressed) | 2.6 MB |
| `node_modules/pkdex` unpacked | 73 MB (learnsets.json alone is 55.8 MB) |
| full consumer `node_modules` | 156 MB (pkdex 73 + @pkmn 52 + typescript 23 + cheerio tree ~8) |
| `import('pkdex')` wall time | 220 to 425 ms |
| peak RSS after import | 285 to 306 MB (baseline 50 MB) |
| heap used after GC | ~85 MB |
| esbuild browser bundle for `Dex.getPokemon('pikachu')` only | 34.4 MB minified |
| raw JSON vs minified JSON | 75.3 MB vs 40.1 MB (files are pretty-printed) |

---

## Verified findings

### BROKEN

#### B1. The package has never been published, and the release pipeline cannot publish it
- Files: `.github/workflows/publish.yml`, `.github/workflows/rebuild-data.yml:55-63`
- Evidence:
  - `npm view pkdex` returns `E404 Not Found`. The README's npm badge and `npm install pkdex` instructions point at nothing.
  - `gh run list --workflow publish.yml`: the last 5 runs (all on tag `v0.1.0`, 2026-04-12) are `failure`. There has never been a successful publish.
  - `git ls-remote --tags origin` shows only `refs/tags/v0.1.0`, yet package.json is at 0.1.11 after four bot rebuilds.
  - rebuild-data.yml does `git tag "v$VERSION"` (lightweight tag) and then `git push --follow-tags`. `--follow-tags` only pushes **annotated** tags, so the tag never leaves the runner.
  - Even if the tag were pushed, it is pushed with `GITHUB_TOKEN`, and GitHub does not trigger other workflows (publish.yml's `on: push: tags`) from events created by `GITHUB_TOKEN`.
- Why it matters: the auto-rebuild, version-bump, tag and publish chain is a dead end at two separate points. Versions 0.1.1 through 0.1.11 exist only as package.json edits.
- Fix: make one workflow do rebuild, test, version, publish and release in a single job, or tag with `git tag -a` and push using a PAT or GitHub App token, or call publish via `workflow_call`. Add a tag-equals-package.json-version check in publish.yml.

#### B2. The README Quick Start crashes: `Dex.load()` does not exist
- Files: `README.md:38,50-55`, `src/dex/index.ts:41-42`
- Evidence: `typeof Dex.load` is `undefined` at runtime. Commit 431559e ("make dex class static") removed it, but the README still teaches `const dex = Dex.load(); dex.getPokemon(...)`. Every README example uses the instance form `dex.`.
- Why it matters: the first line a new user copies throws `TypeError: Dex.load is not a function`.
- Fix: rewrite the README to use `Dex.getPokemon(...)`, or add back `static load() { return Dex; }` as a deprecated shim.

#### B3. Every branded ID type collapses to `never`
- File: `src/types/index.ts:1-17`
- Evidence: `type As<T> = { __brand: T }`, then `SpeciesId = SlugId & As<'SpeciesId'>` where `SlugId = string & As<'SlugId'>`. So `__brand` is `'SlugId' & 'SpeciesId'`, which is `never`. A consumer compile against the shipped `.d.ts`:
  ```
  error TS2345: Argument of type 'string' is not assignable to parameter of type 'never'.
    The intersection 'SpeciesId' was reduced to 'never' because property '__brand' has conflicting types
  ```
  `[SpeciesId] extends [never]` is `true`, and the same holds for `MoveId`. `Learnset.moves` is typed `Record<never, LearnRecord[]>` (that is, `{}`), so `ls.moves['tackle']` fails with TS7053. `Pokemon.id` is `never`, which can be assigned to anything.
- Why it matters: `Dex.getLearnset('bulbasaur')`, `getEvolution`, `getLocation`, `getGame`, `getSprites` and others cannot be called with a string literal unless the caller casts. The README's `'charizard' as SpeciesId` casts only compile because anything can be cast to `never`. The types give no safety at all, which defeats the point of branding.
- Fix: use one brand key per type, for example `type Brand<T, B extends string> = T & { readonly [k in B]: true }`, or a single `unique symbol` brand without nesting. Better for a public data API: drop brands on input parameters and accept `string` (or a generated union of real slugs), and keep brands on outputs only if they add value.

#### B4. `getLearnset` returns the base form's learnset for regional and alternate forms
- File: `src/dex/index.ts:473-478`
- Evidence: `resolvedSlug = pokemonEntry.baseForme ? pokemonEntry.baseForme : slug`. `learnsets.json` contains `raichu-alola` (102 moves, including `psychic`), but `Dex.getLearnset('raichu-alola')` returns `speciesId: 'raichu'` with 176 moves and no `psychic`. The same applies to rotom-wash, meowth-galar, darmanitan-galar, urshifu-rapid-strike, tauros-paldea-combat and others, all of which have their own learnsets.
- Why it matters: wrong data is returned silently for every regional form.
- Fix: `learnsets[slug] ?? (pokemonEntry.baseForme ? learnsets[pokemonEntry.baseForme] : undefined)`.

#### B5. Array filters are AND-only, so "OR" and multi-value filters on single-valued fields always return nothing
- Files: `src/dex/index.ts:125-137` (`_evaluate` uses `options.every`), `src/types/filters.ts:40,59`, `src/dex/index.ts:159-160`, README lines 86, 131, 247
- Evidence:
  - `getAllPokemon({ type: ['Fire','Water'] })` returns 1 (the doc comment says "Fire OR Water"; Fire alone is 112 and Water alone is 199).
  - `getAllPokemon({ generation: [1,2] })` returns 0.
  - README `getAllMoves({ tags:'sound', generation:[1,2,3,4,5] })` returns 0 (sound alone: 33).
  - README `getAllTypes({ generation:[2..9] })` returns 0.
  - `filters.ts:40` says "AND semantics across the array" and `filters.ts:59` says the same syntax is OR. The `getAllPokemon` JSDoc says "use an array of values for OR semantics". The nested-array "AND" form `[['Fire','Flying']]` gives the same result as the flat form.
- Why it matters: the documented filter language does not exist, and OR is impossible to express. Every multi-value filter on a scalar field (generation, category, region, method...) silently returns empty.
- Fix: define it as outer array = OR, inner array = AND (matching the docs), and implement `options.some(...)` at the outer level. Put tests on README examples.

#### B6. Learnset move IDs mix two ID schemes, so the same move appears twice and joins to `moves.json` fail
- Files: `data/learnsets.json` (produced by scripts), consumed by `src/dex/index.ts:484-499,529-530`
- Evidence: bulbasaur's learnset has 50 duplicated pairs such as `["acidspray","acid-spray"]`, `["bodyslam","body-slam"]`. The Showdown-keyed entries hold gen 8-9 records and the kebab entries hold PokeAPI gen 3+ records. Across all learnsets, 47,816 of 90,275 move keys do not exist in `moves.json` (kebab slugs). `getAllLearnsets({ move: 'acid-spray' })` returns 20 species while `'acidspray'` returns 92. For bulbasaur, only 87 of 139 learnset keys resolve via `Dex.getMove`. The methods also split by source (`'tm'` vs `'machine'`).
- Why it matters: "can X learn Y" queries give partial answers depending on which spelling the caller guesses. The data reviewer may own the root cause, but it breaks the runtime API contract (`MoveId` is the key type in both).
- Fix: normalize every learnset key to the `moves.json` slug at build time, merge records, and add a build-time referential-integrity check (every learnset key must exist in moves, and every evolution species must exist in pokemon; 10 evolution species are currently missing from pokemon.json).

#### B7. `engines: node >=18` is false; the package fails to load on Node 18.0-18.19 and 20.0-20.9
- File: `package.json:48-50`, `dist/dex/index.js:2-14`
- Evidence:
  ```
  node-18.19.0 / node-20.9.0:  SyntaxError: Unexpected token 'with'
  node-18.20.4 / node-22.11.0: ExperimentalWarning: Importing JSON modules is an experimental feature
  node-26.13.1:               ok, no warning
  ```
- Why it matters: consumers on those versions crash on import, and Node 18 is EOL anyway. Every Node < 22.12 prints an ExperimentalWarning on every run.
- Fix: if JSON import attributes stay, set `"engines": { "node": ">=20.10" }` (or `>=22.12` to avoid the warning). Better: stop importing JSON as modules (see the distribution proposal), which removes the constraint.

#### B8. `require('pkdex')` fails even on Node versions that support require(esm), and deep data paths are blocked
- File: `package.json:13-18`
- Evidence: Node 26 `require('pkdex')` gives `ERR_PACKAGE_PATH_NOT_EXPORTED: No "exports" main defined`, because the exports map has only `import` and `types` conditions. `import('pkdex/data/types.json')` also gives `ERR_PACKAGE_PATH_NOT_EXPORTED`, even though `data/` is in `files`: 72 MB is shipped and cannot be reached by package specifier.
- Fix:
  ```json
  "exports": {
    ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
    "./data/*": "./data/*",
    "./package.json": "./package.json"
  }
  ```
  (`types` first, per TypeScript's resolution rules; `default` covers require(esm), Deno and bundlers.)

#### B9. `getAllLearnsets({ versionGroup })` alone is ignored
- File: `src/dex/index.ts:528`
- Evidence: the guard is `if (filter.move || filter.method || filter.generation || filter.game)` and leaves out `versionGroup`. `getAllLearnsets({ versionGroup: 'legends-za' })` returns 1150 (all learnsets).
- Fix: add `|| filter.versionGroup` to the guard, or remove the guard and run the record check whenever any record-level filter is set.

#### B10. `PokedexFilter.includes` is required, so most `getAllPokedexes` calls do not compile
- File: `src/types/filters.ts:276`
- Evidence: the consumer compile of `Dex.getAllPokedexes({ region: 'Sinnoh' })` (the method's own JSDoc example) fails with `TS2345: Property 'includes' is missing in type '{ region: "Sinnoh"; }'`.
- Fix: `includes?: FilterField<SpeciesId>;`

#### B11. `EggGroup` type does not match the data; `eggGroup: 'Field'` fails to compile and `'Ground'` returns nothing
- File: `src/types/index.ts:48-50` (changed in a03fb10)
- Evidence: the data's egg groups are `Monster, Grass, Dragon, Water 1, Bug, Flying, Field, ...`. The type lists `Ground` and `Plant` instead of `Field` and `Grass`. Consumer: `TS2322: Type '"Field"' is not assignable to type 'FilterField<EggGroup>'`. Runtime: `eggGroup:'Field'` returns 372, `eggGroup:'Ground'` returns 0. The same change breaks the repo's own typecheck: `scripts/build/supplement.ts(110,3): Type '"Field"' is not assignable to type 'EggGroup'`.
- Fix: revert to the Showdown names, which are what the data uses.

### INACCURATE

#### I1. `typescript` peerDependency and three unused runtime dependencies
- File: `package.json:58-65`
- Evidence: `grep` shows `@pkmn/*` and `cheerio` are imported only under `scripts/`; `dist/` imports nothing outside the package. A fresh `npm i` pulls `@pkmn` (52 MB), `typescript` (23 MB; npm 7+ auto-installs peers) and cheerio with its tree (about 15 packages): roughly 83 MB of the 156 MB `node_modules` is dead weight. cheerio also drags in `undici` for a package that never makes a network call.
- Fix: move `@pkmn/data`, `@pkmn/dex`, `cheerio` and `typescript` to `devDependencies`. The package should have zero runtime dependencies.

#### I2. Inconsistent "not found" contract and case sensitivity across getters
- File: `src/dex/index.ts` (152, 210, 263, 299, 334, 377, 421, 558, 603, 622, 712, 765)
- Evidence:
  - `getPokemon('nope')` returns `undefined`, `getMove('nope')` returns `null`, `getSprites` returns `[]`, `getSpriteUrl('nope')` returns `""` (its JSDoc says `null`), and `getPokedex` returns `undefined | Pokedex | Pokedex[]`.
  - Lookups are lowercased in getPokemon, getLearnset, getSprites, getItemSprites and getPokedex, but not in getMove, getItem, getAbility, getNature, getType, getLocation, getGame or getEvolution (`getMove('Tackle')` is undefined; `getEvolution('Charmeleon')` is null while `getPokemon('Charmeleon')` works).
  - The getSpriteUrl JSDoc precedence list numbers "2." twice and does not match the array.
- Fix: choose one contract, for example `get*` returns `T | undefined` and is always case-insensitive, with an optional `require*` or `get*OrThrow` for callers who want an exception.

#### I3. `getPokedex` has a three-way return type that depends on a boolean and on the data
- File: `src/dex/index.ts:712-721`
- Evidence: `getPokedex('galar', true)` returns an array, `getPokedex('kanto', true)` returns a single object (no DLC), and `getPokedex('nope', true)` returns `undefined`. Callers have to branch on `Array.isArray`.
- Fix: split it into `getPokedex(id): Pokedex | undefined` and `getPokedexWithDLC(id): Pokedex[]`.

#### I4. Boolean filters ignore `false`, and `maxPower: 0` is ignored
- File: `src/dex/index.ts:242-243,744-745`
- Evidence: `getAllPokedexes({ isMainSeries: false })` returns all 39. `getAllMoves({ maxPower: 0 })` returns all 892 (it should return only status and zero-power moves) because of the truthiness check `filter.maxPower &&`.
- Fix: test `!== undefined` and compare equality, as `getAllPokemon` already does for `isLegendary`.

#### I5. `getVersionGroups` ignores `filter.game`, and `filter.name` matches game names, not version-group names
- File: `src/dex/index.ts:803-813`, `src/types/filters.ts` (`VersionGroupFilter`)
- Evidence: `getVersionGroups({ game:'sword' })` returns all 32. `getVersionGroups({ name:'sword-shield' })` returns `[]`, even though `name` is typed `FilterField<VersionGroupName>`.
- Fix: filter `name` against `game.versionGroup`, and implement `game`.

#### I6. `LearnMethod` and the `Pokemon.abilities` tuple do not describe the data
- Files: `src/types/learnset.ts:3-16`, `src/types/pokemon.ts:114`
- Evidence: the data contains methods `xd-purification` and `stadium-surfing-pikachu`, which are not in the union, and never contains `hm` or `tr`, which are. `abilities` is typed `[AbilitySlot, AbilitySlot?, ...]`, but the data stores `null` holes (`[{slot:1,...}, null, {slot:'H',...}, null]`), so `abilities[1] === undefined` is `false` and a `!== undefined` guard lets `null` through.
- Fix: generate these unions from the data at build time, or validate data against the types in tests. Use `(AbilitySlot | null)[]` or drop the holes.

#### I7. README documents `getLearnset(species, generation?)` positionally; the real signature takes an options object
- Files: `README.md:282,305`, `src/dex/index.ts:472`
- Evidence: `Dex.getLearnset('charizard', 1)` silently returns the full 209-move learnset, because `1` is treated as an options object with no fields set.
- Fix: update the README. Consider rejecting non-object options at runtime.

### FRAGILE

#### F1. Eager, monolithic data load: every import parses 72 MB, and bundlers inline all of it
- File: `src/dex/index.ts:2-14`
- Evidence: 220-425 ms and +240-250 MB RSS per process start just to call `getPokemon`. An esbuild browser bundle of `import {Dex} from 'pkdex'; Dex.getPokemon('pikachu')` is 34.4 MB of JS. A static class whose methods reference every dataset cannot be tree-shaken. (A types-only import such as `REGION_MAP` bundles to 2.9 KB, so ESM tree-shaking does work once `Dex` is not referenced.)
- Why it matters: this rules out browsers, edge functions and serverless cold starts for most users, and slows every CLI and test start. The Cloudflare Workers 128 MB memory limit and startup-CPU limit are very likely exceeded (unverified, see S3).
- Fix: see "Recommended distribution shape". In short: per-dataset modules with lazy loading, minified JSON, and a learnsets format that avoids repeating `{"method":..,"generation":..,"games":[]}` 405k times (64 bytes per record).

#### F2. The publish workflow runs no tests, no typecheck and no version/tag consistency check
- File: `.github/workflows/publish.yml:12-17`
- Evidence: the steps are `bun install`, then `bun run compile`, then `bun publish`. `bun test` is never run, and nothing checks that `github.ref_name == v${version}`. `bun install` is not `--frozen-lockfile`.
- Fix: `bun install --frozen-lockfile && bun test && bunx tsc --noEmit -p tsconfig.build.json`, plus a tag/version guard, before publishing.

#### F3. No provenance and no trusted publishing; long-lived `NPM_TOKEN`
- File: `.github/workflows/publish.yml:7-9,16-19`
- Evidence: `permissions` has no `id-token: write`, so provenance and OIDC trusted publishing are impossible. A single long-lived `NPM_TOKEN` secret is used.
- Fix: use npm trusted publishing (OIDC). With `npm publish --provenance --access public` (npm CLI), add `permissions: { contents: write, id-token: write }` and drop the token. See S1 on bun's support.

#### F4. Semver story: data and schema changes ship as patch bumps, with no schema version or changelog
- Files: `rebuild-data.yml:58`, `package.json:3`
- Evidence:
  - The bot always runs `npm version patch`, whatever changed.
  - Commit a03fb10, titled "chore: rebuild data for @pkmn/dex@0.10.11" (a manual commit reusing the bot message), also changed the public `EggGroup` and `LearnMethod` unions in `src/types`, which is a breaking type change, without a version bump.
  - Commit 431559e removed `Dex.load()` (breaking) and went out as 0.1.3 to 0.1.4.
  - There is no CHANGELOG, and no `schemaVersion` or `dataVersion` in `data/`.
- Why it matters: in 0.x, minor bumps are the breaking channel. Consumers cannot tell a data refresh from an API break, and consumers of the JSON release zip have no version marker at all.
- Fix: publish `data/meta.json` with `{ schemaVersion, dataVersion, generatedAt, sources: { "@pkmn/dex": "0.10.11", pokeapi: <sha/date> } }`. Bump minor (in 0.x) whenever `src/types` changes, and gate it in CI by diffing `dist/**/*.d.ts` against the previous release (e.g. api-extractor or a simple hash). Use changesets or conventional-commit release tooling to produce a CHANGELOG. Data-only refreshes stay patch bumps.

#### F5. Shared mutable state: getters return the module-level objects
- File: `src/dex/index.ts:152-154, 480`
- Evidence: `const p = Dex.getPokemon('pikachu'); p.name = 'HACKED'; Dex.getPokemon('pikachu').name` returns `'HACKED'`. `getLearnset` with no options returns the shared object too.
- Fix: type the returns as `Readonly`/`DeepReadonly`, and optionally `Object.freeze` in dev builds. Do not deep-clone 72 MB.

#### F6. Root `tsconfig.json` typecheck runs out of memory at the default 4 GB heap, and fails with 4 errors at 12 GB
- File: `tsconfig.json`
- Evidence: `bunx tsc --noEmit -p tsconfig.json` gives `FATAL ERROR: Reached heap limit ... JavaScript heap out of memory` after about 34 s. With `--max-old-space-size=12000` it finishes in 27 s with:
  ```
  scripts/build/supplement.ts(110,3): TS2322 '"Field"' not assignable to 'EggGroup'
  scripts/build/supplement.ts(111,3): TS2322 '"Grass"' not assignable to 'EggGroup'
  tests/runner.test.ts(1,32): TS2307 Cannot find module 'bun:test'
  tests/utils.ts(1,24): TS2307 Cannot find module 'bun:test'
  ```
  The likely cause is `module: Preserve`, which implies `resolveJsonModule`, so TypeScript infers literal types for the 56 MB learnsets.json. The `bun:test` errors come from `"types": ["node"]`, which excludes `@types/bun`.
- Why it matters: the repo has no working typecheck, which is how B3, B10 and B11 shipped. `bun run compile` (tsconfig.build.json) does pass, in about 14 s.
- Fix: add `"types": ["bun", "node"]`. Stop typing JSON through the compiler: load it with `readFileSync`/`fetch` and cast, or add a `data/*.d.ts` stub. Then add `tsc --noEmit` to CI.

#### F7. Linear scans on every query, with no indexes or memoization
- File: `src/dex/index.ts:422,523-545,673`
- Evidence: `getEvolution` runs `Object.values(evolutions).find(...)` per call. `getAllLearnsets({move})` walks 405k records (about 23 ms per call). `getAllSprites` runs `Object.values(sprites).flat()` and allocates a new array on every call (7-17 ms). Current timings are acceptable for one-off tools and will not scale for UIs that filter per keystroke.
- Fix: build lazy reverse indexes on first use: `speciesToChain`, `moveToLearners`, `speciesToLocations`, and a flattened sprite array. Better still, precompute them at build time as JSON (see the distribution proposal).

### ORGANIZATION

#### O1. Two lockfiles; package-lock.json is stale and wrong
- Files: `package-lock.json`, `bun.lock`
- Evidence: package-lock.json pins `@pkmn/*` 0.10.7 and lacks cheerio, cli-progress and tsx. The bot only updates `bun.lock`. `.npmignore` lists `bun.lock`, but `files` already whitelists, so `.npmignore` has no effect.
- Fix: delete package-lock.json (bun is the toolchain), and delete `.npmignore`.

#### O2. The `Dex` static class is a namespace in disguise
- File: `src/dex/index.ts:41`
- Evidence: a `private constructor` plus only static methods; private helpers are `Dex._normalize` and similar. This blocks tree-shaking (F1) and per-dataset lazy loading.
- Fix: export plain functions per domain (`pkdex/pokemon`, `pkdex/moves`, `pkdex/learnsets`, ...), and keep a `Dex` facade object for convenience.

#### O3. The `getLearnset` options type is inline, non-exported and inconsistent with `LearnsetFilter`
- File: `src/dex/index.ts:472`
- Evidence: `{ generation?: number; game?: GameId; method?: LearnMethod | LearnMethod[]; versionGroup?: VersionGroupName }`. `generation` is `number`, not `Generation` or `FilterField`. The other fields are not `FilterField`. Consumers cannot name the type.
- Fix: export `LearnsetRecordFilter` (or reuse `LearnsetFilter` minus `species`/`move`), with the same FilterField semantics as everywhere else.

#### O4. The release zip duplicates the npm `data/`, has no manifest, and is never produced
- File: `.github/workflows/publish.yml:20-25`
- Evidence: `zip -r pkdex-data-vX.zip data/` is byte-for-byte the npm `data/` folder. The publish step runs before it, so a publish failure means no zip, and no release exists (`gh release list` is empty). The README links to "Download latest" release data that does not exist.
- Fix: produce the zip (or better, the static API tree below) independently of the npm publish, and include `meta.json`.

### NIT

- N1. Sourcemaps and declaration maps ship (`*.js.map`, `*.d.ts.map`) with `sources: ["../../src/dex/index.ts"]`, but `src/` is not in the tarball. Either ship `src/` or drop the maps (`declarationMap: false`, `sourceMap: false`). About 60 KB.
- N2. `"main"` and `"module"` point to the same ESM file. `"main"` pointing at ESM misleads CJS tooling. Drop `module`, and keep `main` only for old resolvers.
- N3. There is no `"sideEffects": false`. It is harmless today, but declare it once the code is split into per-dataset modules.
- N4. `getIconSpriteUrl` hardcodes `raw.githubusercontent.com/nationalpokedex/phms/main/...`, a third-party branch URL that can move or 404. Its docs admit no existence check.
- N5. `getItemSprites` and `getItemSpriteUrl` have no JSDoc, unlike every other public method.
- N6. JSDoc examples in `filters.ts` use `dex.getAllPokemon(...)` (instance), which does not match the static API.
- N7. `getSpriteUrl` falls back to `availableSprites[0]`, so asking for `'shiny'` can silently return a non-shiny sprite.

---

## Review of fba03d2 (`LearnMethod[]` in `getLearnset`)

Diff: `src/dex/index.ts:472,488-491`.

1. **Regression in negation and case-insensitivity.** Before the change, `method` went through `Dex._evaluate`, which supported `'!egg'`, `{not:'egg'}` and case-insensitive matching. Now it is strict `===`: `getLearnset('bulbasaur', {method:'!egg'})` returns 0 moves (previously it returned all non-egg moves), and `{method:'Level-Up'}` returns 0 (previously 28). TypeScript users were already blocked from `'!egg'` by the `LearnMethod` type, but JS users and the documented FilterField semantics were not.
2. **New inconsistency.** In `getLearnset`, an array means OR. In `getAllLearnsets` (same `method` key, `LearnsetFilter.method: FilterField<LearnMethod>`), an array means AND: `getAllLearnsets({ method:['egg','tm'] })` returns 0. Two methods on the same class now read the same syntax in opposite ways.
3. **`method: []`** returns an empty learnset (every record fails `[].some`), whereas `undefined` returns everything. That is defensible, but it is a footgun. Treat an empty array as "no filter" or document it.
4. **No test.** The commit touched no test file, and there is no test for the array form.
5. **Diff noise.** Half the diff realigns import whitespace, which hides the one-line behavior change in review.
6. It did not fix the neighbouring bugs: B4 (wrong learnset for forms) is three lines above, and `generation` is still typed `number`.

Suggested fix: fix `_evaluate` once (B5: outer array = OR) and route `method` back through it. Then both methods agree, negation and case-folding return, and the special case goes away.

---

## Suspicions (not verified)

- S1. **`bun publish` and provenance/OIDC.** I believe `bun publish` reads `NPM_CONFIG_TOKEN`, so the token wiring is plausibly right. As far as I know it does not support `--provenance` or npm trusted publishing. npm also tightened token rules in late 2025 (classic tokens revoked, granular write tokens short-lived). The five failed publish runs in April could be token or 2FA related; the logs have expired (HTTP 410), so I could not confirm the cause. Switching to `npm publish --provenance` with OIDC avoids both questions.
- S2. **npm name availability.** `pkdex` 404s on the registry. npm sometimes rejects new names that are "too similar" to existing ones. This needs a real publish attempt or `npm publish --dry-run` with auth.
- S3. **Edge runtimes.** The bundle is 34 MB minified JS (about 2 MB gzip). Cloudflare Workers' 128 MB memory limit and startup CPU budget make it very unlikely to deploy. I have not tested this.
- S4. **Webpack and Vite.** esbuild handled the `with { type: "json" }` imports fine. Older webpack 5 releases and some Jest/ts-jest setups do not parse import attributes. Vite dev mode would transform the 56 MB JSON through its JSON plugin on each cold start. Untested.
- S5. **Deno.** It should work via `npm:pkdex` (it supports JSON import attributes), but it was not tested because Deno is not installed here.
- S6. **jsDelivr per-file limit.** I believe jsDelivr refuses npm files over 20 MB, so `cdn.jsdelivr.net/npm/pkdex/data/learnsets.json` (55.8 MB) would not be served. Splitting per entity solves this.

---

## Recommended distribution shape

The data is the product, and the `Dex` class is a thin convenience layer. Ship three artifacts from one build, with one version and one `meta.json`.

### 1. Static JSON API (primary "static API for tools")
Generate a per-entity tree, minified, and serve it from GitHub Pages (a `gh-pages` branch, or an `actions/deploy-pages` artifact so the 56 MB blobs stay out of `main`'s history) and/or jsDelivr off the npm tarball or GitHub tag:

```
/v1/                                   # schemaVersion in the path; bump on breaking schema change
  meta.json                            # { schemaVersion, dataVersion, generatedAt, sources, counts }
  pokemon/index.json                   # [{ id, name, num, types, generation, tags, baseForme }]  ~150 KB
  pokemon/{id}.json                    # full record, median 1.6 KB
  learnsets/{speciesId}.json           # median 13 KB, max ~205 KB; own learnset per form
  moves/index.json, moves/{id}.json
  items/…, abilities/…, natures.json, types.json, games.json, pokedexes/…, locations/…
  evolutions/{chainId}.json
  sprites/{speciesId}.json
  indexes/move-learners/{moveId}.json  # precomputed reverse index: species that learn a move (+ methods)
  indexes/species-locations/{speciesId}.json
  indexes/species-chain.json           # speciesId -> chainId
```

- Tools in any language can `fetch('https://<user>.github.io/pkdex/v1/pokemon/pikachu.json')` with no npm, no 72 MB download and no parse cost.
- Precomputed indexes replace the runtime linear scans (F7).
- Path-versioned (`/v1/`), so a schema break ships as `/v2/` while `/v1/` stays frozen or keeps getting data-only refreshes.
- Learnset records should be compacted, e.g. `{"m":"tm","g":9}` with empty `games` omitted, or a columnar `[method, gen, vgIndex, level]` tuple. This cuts 55.8 MB substantially. Minifying alone takes the dataset from 75 MB to 40 MB.

### 2. npm package `pkdex` (typed client, zero runtime deps)
```
package.json
  "type": "module",
  "sideEffects": false,
  "engines": { "node": ">=20.10" },            # or drop JSON imports and support >=18
  "exports": {
    ".":            { "types": "./dist/index.d.ts",     "default": "./dist/index.js" },
    "./pokemon":    { "types": "./dist/pokemon.d.ts",   "default": "./dist/pokemon.js" },
    "./learnsets":  { "types": "./dist/learnsets.d.ts", "default": "./dist/learnsets.js" },
    ...                                         # one subpath per dataset
    "./data/*":     "./data/*",                 # raw minified JSON, for people who just want files
    "./package.json": "./package.json"
  },
  "dependencies": {}                            # @pkmn/*, cheerio, typescript -> devDependencies
```
- Each subpath module loads only its own dataset. In Node, use `readFileSync(new URL('../data/x.json', import.meta.url))` inside a lazy getter: no import attributes, it works on Node 18+ and in bundlers that understand `new URL(..., import.meta.url)`, and there is no 34 MB bundle unless you call it.
- For browsers and edge, ship an async client (`pkdex/remote`) that fetches from the static API above with an in-memory cache: `await getPokemon('pikachu')`. Keep the sync API for Node and tooling.
- The root `pkdex` export stays a convenience facade (`Dex.getPokemon` etc.) for backwards compatibility. Importing it is the only thing that loads everything.
- Consider a separate `pkdex-data` package holding only the JSON, so the client can version independently of data refreshes (data bumps are patch bumps on `pkdex-data`; `pkdex` depends on `pkdex-data@^1`).

### 3. GitHub Release asset
`pkdex-data-vX.Y.Z.zip` = the `/v1/` tree plus `meta.json`, built by the same job, attached regardless of npm publish success.

### Release pipeline (single workflow)
`rebuild` (cron or dispatch) → `bun install --frozen-lockfile` → `bun run build` → data integrity checks (B6-style referential checks, data-vs-types validation) → `bun test` → `tsc --noEmit` → API diff on `dist/*.d.ts` (changed → minor in 0.x, otherwise patch) → `npm version` → `npm publish --provenance` (OIDC) → deploy Pages → create Release with zip → push annotated tag. Everything runs in one job, so the GITHUB_TOKEN-does-not-trigger-workflows problem (B1) cannot occur.
