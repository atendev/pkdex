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
