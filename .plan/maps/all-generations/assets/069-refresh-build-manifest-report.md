# Decision report: Refresh the committed build manifest from a full build

Audit: council APPROVE, round 2, full mode. Claude 8, Gemini 8, GPT 9. Round 1 was Claude 7, Gemini 8, GPT 6, both low scores on the same scope problem, which was rebutted with source references. Three minor problems handled, none declined.

## Decisions

All by the main thread unless stated.

1. **Which cache and which build?** A full offline build (`--offline --out <scratchpad> --manifests manifests`) against a copy of the newest sibling worktree's `.cache/sources`. PokeAPI was fetched 2026-12-09, and its meta hash is unchanged from the committed manifest. No refetch, no network. `--out` kept `data/` out of the repo. The build wrote both manifests itself, so no file was hand-edited.
2. **`source-manifest.json` too?** Yes. The build writes it in the same call as the build manifest (`scripts/pipeline/build.ts:218`) and the build manifest pins its sha256 (`scripts/pipeline/manifest.ts:92`). A build manifest alone would point at a stale source manifest. Raised by two seats in round 1 as a scope problem; rebutted, and Claude and GPT dropped it in round 2.
3. **`schema-fingerprint.json` too?** Yes. Its path list derives from the build manifest's file list (`scripts/release.ts:36-40`). `release fingerprint --check` passed on HEAD and failed with the refreshed manifest (84 new files). Regenerated with `bun run release fingerprint`. Three globs added: `indexes/item-holders.json`, `indexes/version-groups/*.json`, `presence/*.json`.
4. **`ids.json` and `api/pkdex.d.ts`?** Probed with `release snapshot` against the new build. `ids.json` changed and was reverted, because only the release workflow rewrites it and no CI gate checks it. The API report did not change.
5. **Is the build repeatable?** Yes. A second full build gave byte-identical manifests.
6. **Cache provenance:** sibling cache, fetched 2026-12-09, offline. Stated here and in the ticket answer because the build is only as current as that cache.

## Verification

- `bun test --timeout 30000 tests`: 1189 pass, 12 skip, 0 fail.
- `bun run typecheck` clean. `bun run release fingerprint --check` current. `docs:check` all ok (after `tsc -p tsconfig.build.json`).
- Build manifest: files 11,918 to 12,002 (84 added, 0 removed, 4,187 hashes changed because the committed manifest predates many merged tickets). No entity key removed or decreased. Non-hash changes: abilities 317 to 318, moves 935 to 953, types 19 to 21, new `history.*` and `presence*` counts.
- Source manifest: `@pkmn` packages 0.10.15 to 0.11.2 (matches `package.json`), `@pkmn/sets` 6.0.0 to 8.0.0, `pokeapi.fetched` 2026-12-05 to 2026-12-09, new `itemPrices` and `shadowMoves` rows.

## Handled minor problems

- Gemini: the evidence file left out dotted entity keys and the `shadowMoves` source row. Corrected in the evidence file. The work itself was right.
- Claude and GPT: cache provenance. Written into this report and the ticket answer.

## Surfaced

- `manifests/ids.json` is stale against the full build (new IDs such as `aura-guard`, `special-order` and the shadow moves). The release workflow rewrites it with `release snapshot`. Nothing gates it in CI, so no ticket was opened.
