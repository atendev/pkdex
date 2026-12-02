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

Branch `t3/pkdex-client-api`, last commit is the `wip:` commit right after `46d2733`. Audit round 0, no council yet. Tag `wfm-pkdex-rebuild-036-1796212438`.

**Done**
- Item 1 committed (`46d2733`): `src/records.ts` (public record types), `src/errors.ts`, `src/source.ts` and `src/source.node.ts` (readers), `src/options.ts`, `scripts/generate-client.ts` (writes `src/generated/{encounters,sprite-vocabulary,version}.ts`, run `bun run generate` after `bun run build`), `package.json` exports/engines/scripts.
- Item 2 written, compiles, untested (wip commit): `src/loader.ts` (cache, abort, meta schema check), `src/filters.ts`, `src/core.ts` (memo, index, renames, resolveId), `src/entities.ts` (get/list/bySource for species, formes, moves, items, abilities, pokedexes, locations, locationAreas, closed sets, `formes.species/appearance`, `pokedexes.forSpecies`), `src/dex.ts` (full `Dex` interface incl. item 3 namespaces).
- Build changes: `meta.json` gets `sources.sprites` (commit), `location-areas/index.json` added (`scripts/pipeline/layout.ts`, `build.ts`). `tests/pipeline/layout.test.ts` may need the new file in its list.

**Left, in order**
1. Item 2 tail: `src/client.ts` with `createClient(defaultReader, options)`, `meta()`, `machines.get`, `isId`, `clearCache`; entries `src/index.ts` (jsDelivr via `urlReader(jsdelivrBase(PACKAGE_VERSION))`) and `src/index.node.ts` (`fileReader(new URL('../data/', import.meta.url))`); both export `createDex`, `PkdexError` and all types. Commit item 2.
2. Item 3: `learnsets` (default order scarlet-violet, legends-za, rest newest first, never champions; `includeEvents`, `includePrevoEggMoves` per spec 14.6), `moves.learners`, `encounters`, `sprites` (use `SPRITE_FILES`, `meta.sources.sprites`), `evolution`, renames. Item 4: delete `src/dex`, `src/types` (needs `scripts/build/pokemon.ts` and `supplement.ts` legacy `@types` imports moved to a local file first), fix `scripts/testing.ts`, tsconfig paths, `tests/ids/toIdLint.test.ts:33` mentions `src/dex/index.ts`. Item 5: tests (fixture tree behavior, type tests, mocked fetch, real-build tests), declaration report (`.d.ts` snapshot vs API Extractor, record choice), packed smoke test. Item 6: council single-mode, report, DONE.

**Notes**
- The Jev bash guard held `git rm -r src/dex src/types`. Not run. Ask or use another route when item 4 comes.
- `formes.bySource` resolves forme source IDs only, appearance source IDs are not indexed (surface a ticket).
- Read first: `src/dex.ts`, `src/entities.ts`, `src/core.ts`, spec 14.6 to 14.8.
