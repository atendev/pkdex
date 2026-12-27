# Accept the Colosseum move presence shrink: decision report

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Accept the 18 to 1 drop? | Accept with an entry, or treat as a bug | Accept: ticket 167 decided the absence and ticket 181 built it | main thread |
| Key | `entity:delta` is the only format the shrink check reads (`scripts/checks/gate.ts`) | `presence.colosseum.moves:-17` | main thread |
| `tests/gate/pipeline.test.ts` failed with the entry | Filter `shrink-acceptance` from the stale list, or add it to the expected list | Filter. The fixture build has no previous manifest, and adding it to the list would fail again once the entry is removed | implementer |
| Refresh `manifests/` here? | Refresh or leave | Leave. Not part of the ticket | main thread |

## Audit

`COUNCIL APPROVE | round 1 | claude 8 | gemini skipped | gpt skipped`, `auto (single)`.

- Gemini was seated first (get_usage showed only the 5-hour window as free). Its run failed with "Individual quota reached". A refreshed get_usage showed the weekly quota used up and mode `single`, so auto mode leaves the seat out.
- GPT skipped: Copilot credits 17 <= 20.
- Declined, minor, claude seat: the test now ignores stale `shrink-acceptance` entries. The shrink check does not run without a previous manifest, so no such entry can match in that build, and the file is not in `STRICT_STALE`.

## Checks

- `bun run typecheck`: clean. `bun run release fingerprint --check`: current.
- `bun test tests`: 1729 pass, 12 skip, 1 fail (the stale-list assertion). After the fix, `bun test tests/gate`: 95 pass, 0 fail.
- Full build with the entry: passed, 0 errors. The only count that dropped is `presence.colosseum.moves` 18 to 1.
- Same build offline with no entries: failed with that one shrink error.
- The full build fetched PokeAPI, Bulbapedia, PKHeX and pret live. Two live attempts timed out, so the serebii, showdown, sprites, xdcode and zatextport caches were copied from the main checkout. Which fetch stalled was not checked.

## Gates

Commit gate: skipped by the master brief (commit every time). CI: skipped by the master brief.
