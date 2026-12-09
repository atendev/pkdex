# Decision report: Build debut-group forme absence

Status: resolved. The council approved in round 2. claude 8, gemini 9, gpt 9.

## Audit

Rounds 1 and 2 on `d458eee`, full mode by quota. No code changed between them, so claude and gpt did not re-check.

| Seat | Result |
| --- | --- |
| claude (haiku) | APPROVE, 8, two minor problems |
| gpt (`gpt-6.1-sol`) | APPROVE, 9, none |
| gemini (`gemini-4-neon`, round 2) | APPROVE, 9, none |

In round 1 the gemini seat failed with `model_unavailable`, because `gemini-4-argon-high` had left Antigravity's catalog. The user chose `gemini-4-neon` and the `council-audit` seat table now names it.

Declined (claude only, minor):

1. No test for an `unknown` entry on a derived-absent forme. `scripts/presence/rosters.ts:100-103` applies every override before it calls the verdict, so the rule never sees such a cell.
2. The DLC test relies on `DLC_BASE`. `scripts/presence/build.ts:19` maps `the-teal-mask` to `scarlet-violet`.

## Decisions made while building

| Question | Options | Choice | By |
| --- | --- | --- | --- |
| What excuses check 106 (a learnset row names a derived-absent forme)? | any entry; `present` only | `present` only, the literal spec reading. An `unknown` entry does not excuse it | implementer |
| A form row with no debut value | drop the whole forme; skip the row | skip the row, the forme's other rows still count | implementer |
| How to refresh the cache for the changed query | `--refresh`; default mode | default mode over a copy of the main checkout's `.cache/sources`, which fetched only the new `pokemonForms` page | implementer |
| Manifests rewritten by the local build | commit; restore | restore, as `CONTRIBUTING.md` says for a local build | implementer |
| Test fixtures | run `trim-fixtures`; patch one file | patch `pokemonForms.json.gz` only. 1579 rows gained `versiongroup`, with no other field changed | implementer |

## Evidence

- `bun test tests`: 1153 pass, 0 fail. After a later one-line comment move, the presence and granularity tests passed (80).
- Type check, `release fingerprint --check`, `docs:check`, `api-report` (no change) and `build:fixtures` pass.
- Full `bun run build` passes. Both builds report one line: `diamond-pearl: 8 formes absent by the debut-group rule: giratina-origin, pichu-spiky-eared, rotom-fan, rotom-frost, rotom-heat, rotom-mow, rotom-wash, shaymin-sky`.
- `RELEASE_ORDER` matches the probe's "Release months": 32 entries, same order and months.

## Skipped gates

No commit question (child of wayfinder-master) and no CI run.
