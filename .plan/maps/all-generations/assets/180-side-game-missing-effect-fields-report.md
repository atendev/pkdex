# Decision report: ticket 180, keep moveSnapshots effect fields out of the side-game missing fields

Council audit: APPROVE in round 1. claude 8, gemini 10, gpt skipped (auto mode, two-seat: Copilot credits 17 <= 20).

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Where to fix it? | Filter the names in `sideGameFields.ts`; stop `collectMissing` counting the intermediate output | `INTERMEDIATE_OUTPUTS` gains `moveSnapshots`. It is the input of the `moves` file, so its markers were counted twice. | main thread |
| Other outputs with the same fault? | Only `moveSnapshots`; also `typeSnapshots` | Also `typeSnapshots`, the input of the `types` file. The side-game table does not change for it. | main thread |
| How to regenerate the table? | Hand-edit; full build | Full build, as tickets 149 and 176 did. `docs/limitations.md` regenerated from it. | main thread |
| Build stopped on a shrink | Add an acceptance entry; build locally with `--allow-shrink` | Local `--allow-shrink`. `presence.colosseum.moves` 18 to 1 is ticket 181's intended absence. `manifests/` restored. | main thread |

Declined minor problem (claude seat): `typeSnapshots` was not asked for and shares a test with `moveSnapshots`. Declined: it is the same double count in the same set, and the test fails if either name is missing.

Checks: `bun test tests` 1723 pass, 12 skip, 0 fail; `typecheck` and `docs:check` clean. The table diff is the two names leaving `universe` and Colosseum's `missing`. The first full build used an old copy of the main checkout's source cache and failed on shrink checks; `--refresh pokeapi` cleared all but the Colosseum one.

Gates: commit gate skipped per the master's brief (commit every time); CI skipped (billing block, local checks are the gate).
