# Fix client rename keys: decision report

Auto mode. Task ticket, so there was no grilling subagent. Council: auto (full), round 1, `APPROVE`.

## Result

- The client now reads `renames.json` under the keys the build writes: the data directory or root file name. Renames of `location-areas`, `version-groups` and `learn-methods` were never followed before.
- Filter refs (`pokedexes.versionGroups`) and selectors that resolve a version group through `versionGroups.get` follow too.
- No data, curated entry or schema changed. Nothing was released or published.

## Decisions

| # | Question | Options | Choice and reason | Who |
| --- | --- | --- | --- | --- |
| 1 | Which side changes? | Client reads the build's keys; build writes the client's camelCase names | Client. The build keys match the release ID diff, `curated/renames.json`, `curated/legacy-ids.json` and the file paths a raw-file reader sees. | main thread |
| 2 | How is the agreement tested? | Hand-written client fixture only; real pipeline build read by the client | Both. A gate test builds with one entry per type the client reads and follows each one. Before the fix it listed exactly the three broken types. The client fixture had copied the bug (`versionGroups`) and is corrected. | main thread |
| 3 | Where is the key format documented? | TSDoc only; also README and schema guide | TSDoc on `Core`, README and `docs/schema/README.md`; `api/pkdex.d.ts` regenerated. | main thread |
| 4 | Changelog entry? | Add; skip | Skip. No release has shipped the broken lookup. | main thread |

## Audit

| Round | claude (haiku) | gemini | gpt |
| --- | --- | --- | --- |
| 1 | APPROVE 8 | APPROVE 10 | APPROVE 9 |

## Declined minor problems

- claude: only the `locationAreas.location` and `pokedexes.versionGroups` filter refs have new assertions. Declined: the other refs use the same key strings as before this change, and `species.list({ formes })` already has a rename test.

## Checks

Type check passes. `bun test tests`: 628 pass, 11 skip, 0 fail. `docs:check` passes after building `dist` with `tsc -p tsconfig.build.json`. `bun run generate` fails in this worktree because `data/` is absent.

## Found, not fixed

The `method` option of `learnsets.get` checks its value against `learn-methods.json` without reading renames, so an old learn method ID is `bad-argument` there. No learn method has been renamed.

## Gates

The runner's commit gate was replaced by the master's instruction to commit every time. CI was not started.
