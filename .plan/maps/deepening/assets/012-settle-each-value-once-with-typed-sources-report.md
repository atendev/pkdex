# 012: Settle each forme value once, with typed source names

Audit: APPROVE, round 1, single-mode (haiku seat, score 8). Gemini and Copilot were out of quota.

## Decisions

| Question | Choice | Who |
| --- | --- | --- |
| Where do mechanics markers live? | In the resolver (`markFormes`, `markSpecies`); the writer only diffs. This refines ticket 002's "writers add mechanics markers", as ticket 012 asks. | implementer |
| How do snapshot corrections reach the writer? | `settleOwn` returns them; new bag key `historySnapshot`. | implementer |
| Is `HistoryInput.mechanics` optional? | Required. | implementer |
| What labels the Serebii-only and Champions values? | `serebii` for Serebii-only values; Champions PP is `serebii` or the `champions` mod. `Source` union and one `UNSOURCED`. | implementer |
| Do the conflict exceptions change? | No. The 19 entries on formes with no `@pkmn` entry say what PokeAPI gives; none says `@pkmn` gave a value. | implementer |
| Split `compare.ts`, derive granularity? | Left to tickets 014 and 013. `hiddenAbility.ts` was split out so the check and resolver can import it. | implementer |

## Declined minor problems

- Z-A fallback in `settleMoves.ts` gates on `type`/`power` by name. `settleMoves.ts` is the resolver, not a writer, and the datamine move layer (`compare.ts`) gives exactly those two fields, both always defined.
- XD compare values now pass `H: undefined`. `abilitySlots` in `xdCode.ts` returns only slots 0 and 1, and a generation 3 base has no `abilities.H` to compare.

## Checks

- Typecheck clean. `bun test tests`: 1780 pass, 1 skip, 1 fail.
- The failure is `real build > a sprite URL is pinned to the sprites commit in meta`. It fails the same way on base `90ffb2b` with base data. Likely a stale local sprite cache; not confirmed.
- `release fingerprint --check`, `docs:check` pass; `api-report` leaves no diff.
- `build --offline`, base `90ffb2b` against this branch, one cache: `data/` and manifests identical, `report.json` differs only in `startedAt`, `durationMs`, `commit`, step timings. No finding changed.
- The handoff's 12 skips were the missing `data/` folder.
- The main checkout's `.cache/sources/pokeapi` is stale: a build from it fails 5 presence checks. `--refresh pokeapi` on a copy fixed it.
