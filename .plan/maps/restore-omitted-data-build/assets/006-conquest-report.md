# Ship Pokémon Conquest data: decisions

All choices were made by the agent in auto mode.

| Question | Options | Choice |
| --- | --- | --- |
| Where the data comes from | PokeAPI GraphQL; its CSV files | CSV files at a pinned commit, because GraphQL has no Conquest tables. New source `pokeapiCsv`. |
| How rows join to our records | by name; by `sourceIds.pokeapi` | `sourceIds.pokeapi`; a miss fails the build. Conquest-only ability IDs come from the name and must not collide. |
| What makes `list` work | read every file; index files | `species/index.json` and `warriors/index.json`, beside the ticket's files. |
| How move text is reached | move records only; extra sets | `dex.conquest.effects`, `ranges` and `displacements`, keyed by number. |
| Placeholders in prose | fill in; keep verbatim | Verbatim, with `$effect_chance`, `$target` and `$Target` documented. |
| Views (`dex.at`) | include; leave out | Left out. Conquest is outside version groups. |

## Audit

Council, round 1: APPROVE. claude `claude-opus-5-6` 8, gemini `gemini-4-neon` 8. gpt skipped: 17 Copilot credits left.

All four minor problems were fixed: the redaction note on a Conquest schema page, the undocumented `$Target`, IDs inside Conquest's single files not compared between releases, and a rename lookup without an own-key check. None declined.

## Known limits

- Release checks file every Conquest ID under one `conquest` type, so renaming a species would be reported as a removed Conquest ID unless `renames.json` covers it there.
- `manifests/schema-fingerprint.json` takes its path list from the last real build, so Conquest paths appear after the next one.
- `bun run generate` needs a built `data/`, so it was not run; no generated client file changed.
- No build against live PokeAPI data was run. Tests use the committed fixtures, and the Conquest fixture is the whole extract.
