# Build the manual fill file: decision report

Commit gate: committed without asking, as the master's brief directs. The branch is not merged. CI was not run.

## Decisions

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Where do fills apply? | In each history builder, or one pass after the transform | One pass after the transform and before the gate. History builders in other tickets get fills with no change of their own. | implementer |
| 2 | Which marker codes can be filled? | `no-source` only, or any marker | Any marker, because spec 3.2 says a filled value replaces the marker. | implementer |
| 3 | What does a `:scarlet-violet` key do? | Alias the top-level key, or fail | Fail, with a message naming the top-level key. | implementer |
| 4 | Does a top-level fill change other groups? | Yes, or they keep the old marker | They keep it, since a fill changes only the value its key names. Presence rosters decide which groups need an overlay. | implementer |
| 5 | What about a kind whose records ship no per-group values yet? Only types do today. | Add `history` to the other schemas now, or fill the top level only | Fill the top level only. The kind's schema decides: once a history ticket adds `history` to it, decision 4 applies with no change here. A `:<versionGroup>` key fails until then. | implementer, after the fixtures proof failed the `schema:formes` check |
| 6 | Which indexes are rebuilt? | All, or only those that copy a fillable field | The formes index only. The species, items and abilities indexes are built later from records, and the Pokédex index copies no fillable field. | implementer |
| 7 | Do `absent-fields.json` entries change? | Remove on fill, or keep | Keep. The transform consumes them before fills run. | ticket |

## Audit

Full three-seat council. **APPROVE in round 2**: claude 8, gemini 9, gpt 9.

| Problem | Seat | Outcome |
|---|---|---|
| A `history.…` key path passed validation and the fill was silently dropped (blocking) | gemini | Fixed: the path is an error. |
| A rejected entry did not stop other fills on its record | gemini | Fixed: the record is left unchanged. |
| Fills could make an `absent-fields` entry look stale (blocking) | gpt | Rebutted: every consumer runs in the transform, before fills. gpt dropped it. |
| `historyOutputs()` relies on plain object schemas | claude | Declined: all seven record schemas are plain objects. |
| Doc kind list not provable from the diff | claude | Declined: `HISTORY_OUTPUTS` covers them. |
| Doc's report path and `pokedexes` mapping not provable from the diff | claude | Declined: `collectMissing` matches the doc. |

## Evidence

- `bunx tsc --noEmit` clean, `bun test tests` 975 pass and 11 skip, `bun run release fingerprint --check` current.
- A fixtures build with temporary entries `forme:absol-mega-z:evYield` and `pokedex:national:introducedIn` passed with no errors and no stale `absent-fields` entry. Both values reached the written files, and the marker count went from 115 to 113. The file ships empty.
- `bun run docs:check` passes every check but the `ts` snippets one, which needs a `dist/` build this ticket did not make. The new doc has no `ts` block.
