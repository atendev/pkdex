# Move forme and species settling out of compare.ts

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Where does the table reader (`gameTables`) live? | stay in `compare.ts`, move with the settling | Move. `settleOwn` defaults to it, and `compare.ts` imports it. | implementer |
| Where do `HistoryInput`, `HistoryValues` and `SnapshotValues` live? | move, stay | Stay in `compare.ts`; `settleEntities.ts` imports them as types, so there is no runtime cycle and the merge with ticket 013 stays small. | implementer |
| What is the duplicated `pkmnSpecies` helper? | the ticket's line numbers predate ticket 012 | The `@pkmn` species lookup in `hiddenAbility.ts` and the `abilities.S` lookup in the settling. The latter now calls the exported `pkmnSpecies`, which caches the generation base. | implementer |
| Shell guard held the script that would do the move | run it, skip it | Skip it; the move was made with the file edit tools. | user |

## Checks

- Typecheck passes. `bun test tests`: 1770 pass, 12 skip, 0 fail. `release fingerprint --check`, `docs:check` and `api-report` are clean.
- `build --offline` at `b4a3afd` and on this branch with one source cache: `data/` and manifests identical; `report.json` differs only in start time, duration, commit and step timings. No finding changed.
- The source cache was a copy of another worktree's, with `--refresh pokeapi`.
- The removed block and the new module differ only in the `export` on `gameTables` and the `abilities.S` lookup.

## Audit

Single mode (Claude seat, haiku): Gemini weekly quota used up, Copilot at 17 credits. Round 1: APPROVE, 8.

Declined minor problems:

- Possible unused imports in `compare.ts`: `tsc --noUnusedLocals` lists none there.
- `pkmnSpecies` loads the generation base eagerly: it is cached per generation, and the old code loaded it uncached.
- The second `pkmnSpecies` copy is not visible in the diff: it is the `abilities.S` lookup, and `grep` finds one definition.
