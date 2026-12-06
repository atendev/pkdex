# Follow renames in the learn method selector: decision report

Auto mode. Task ticket, so there was no grilling subagent. Council: auto (full), round 1, `APPROVE`.

## Result

- The `method` option of `learnsets.get` and `moves.learners` follows `learn-methods` renames, one hop, in every shape: one value, an array and `{ not }`.
- An unknown method, a rename that points at nothing and a rename that points at `event` stay `bad-argument`.
- No learn method has been renamed, so no data changed. Nothing was released or published.

## Decisions

| # | Question | Options | Choice and reason | Who |
| --- | --- | --- | --- | --- |
| 1 | Where is the old ID resolved? | Pass a resolver backed by `learnMethods.get` into `buildLearnsets`; repeat the rename lookup inside `learnsets.ts` | Resolver. `learnMethods.get` already follows renames, and the `versionGroup` selector is wired the same way. The separate `learn-method-ids` set is gone. | main thread |
| 2 | Does `moves.learners` change too? | Yes; only `learnsets.get` as the ticket names | Yes. Both go through one parser, and the test covers both. | main thread |
| 3 | When is `learn-methods.json` loaded? | On every call, as before; only when `method` is given | Only when given. It follows from decision 1, and a call without `method` has nothing to check. | main thread |
| 4 | `api/pkdex.d.ts` | Keep the internal signature unchanged; regenerate | Regenerated. The report covers internal modules, so the new `buildLearnsets` parameter shows there. No public type changed. | main thread |
| 5 | Docs or changelog entry? | Add; skip | Skip. The README already says the client follows renames, and no release has shipped the selector without it. | main thread |
| 6 | Extend the real-build gate test? | Add the selector; client fixture test only | Fixture test only. The gate test already follows a `learn-methods` rename through `learnMethods.get`, which the selector now uses. | main thread |

## Audit

| Round | claude (haiku) | gemini | gpt |
| --- | --- | --- | --- |
| 1 | APPROVE 9 | APPROVE 10 | APPROVE 10 |

## Declined minor problems

None. No seat listed a problem.

## Checks

The new test failed before the fix with `unknown learn method "old-machine"`. After it: `bun run typecheck` passes, `bun test tests` gives 630 pass, 11 skip, 0 fail, and `docs:check` passes after building `dist` with `tsc -p tsconfig.build.json`.

## Gates

The runner's commit gate was replaced by the master's instruction to commit every time. CI was not started.
