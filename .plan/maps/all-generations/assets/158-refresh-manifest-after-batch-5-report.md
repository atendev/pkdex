# Decision report: refresh the manifests after batch 5 (ticket 158)

Audit: council APPROVE, round 2, single-mode (claude, haiku) 8. Gemini and GPT skipped, no quota.

## Result

One full online build passed. **No row of `tables/side-game-fields.json` moved**: regenerating it from the build leaves no diff.

`manifests/build-manifest.json` against the last commit:

- Files: 14021. 95 added (all under `indexes/`), 885 changed, none removed. Every hash matches the built `data/`.
- Entities: BDSP encounters 1581 to 1665 and 1579 to 1663, formeWildZones 291 to 386 (Grand Underground wild zones). `presence.legends-arceus.items` is new at 149 (bag lists). history.move 5490 to 5515 and history.species 6660 to 6900. `presence.colosseum.moves` 18 to 1, the shrink that tickets 181 and 187 decided.

`manifests/source-manifest.json`: fetch dates, new entries, and four changed hashes. None of the four is an upstream change:

- `arceus/effects`, `legends-arceus-moves`, `legends-za-moves`: the code at `e39ea3f` run on today's pages reproduces the old hashes, so the extractors changed.
- `bdsp-acuity-lakefront`: the extractor before `9d903dc` gives the old hash and `9d903dc` gives the new one, at the same page revision. Ticket 130's build recorded a cached extract from before that fix, because the cache key did not change with it.

## Decisions

All by the main thread.

| Question | Options | Choice |
|---|---|---|
| Which source cache? | A sibling's trimmed fixture cache, or an empty one | Empty, fetched online. No full cache existed in any checkout |
| PokeAPI answered 429 | Stop, or wait and retry | Retried every 10 minutes. The fourth retry passed, reusing what this checkout had fetched |
| `presence.colosseum.moves:-17` in `exceptions/shrink-acceptance.json` | Keep it as a stale entry, or remove it | Removed. The new manifest is the baseline, and a second build passes without it |
| `ids.json` | Refresh or leave | Left, the release workflow rewrites it (ticket 069) |
| Is the build repeatable? | | A second `--offline` build gave byte-identical manifests |

## Audit rounds

- Round 1: DISAPPROVE 6. No proof the cache started empty, and the causes of the four hash changes were unproven. Both were answered with command output and the old-code probes.
- Round 2: APPROVE 8. One minor point: the evidence did not say whether the first build reported the shrink entry as stale. It could not have, since that build compared against the old manifest and needed the entry. Not declined, answered here.

## Checks

`bun test tests` (with `data/` moved out) 1750 pass, 12 skip, 0 fail. Typecheck, compile and `docs:check` pass, `api-report` shows no diff, and `release fingerprint --check` is current. No CI run.
