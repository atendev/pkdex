# Decision report: What does a source adapter own?

The main thread wrote the questions, options and recommendations. A grilling subagent (`sonnet`) answered them in two rounds and accepted every recommendation. The user was not interviewed (auto mode).

## Facts checked at `f2c03a1`

- Adding a fetched source today touches `SOURCE_GROUPS`, `FetchedSources`, `FetchDeps` (`sources.ts`), `SEEDS` (`steps.ts`), `BuildEnv` and the deps literal (`build.ts`), the type and the builder in `manifest.ts`, `fixtureSources.ts` and `trim-fixtures.ts`, besides its own file and `SOURCE_TRUST`.
- Fakes run as the cache's fetcher, so a fixture value is written at the real cache key. Bulbapedia's fake skips the cache instead. `fetchSerebiiSource` branches on `!deps.fetchSerebii` to skip three parts under a fake.
- Serebii has five cache entries. The cached extract holds an empty `drops` and no `effects`, `styles` or `moveEffects`. The committed fixture holds all of them.
- `scripts/golden.ts` passes no `--cache`, so `--fixtures` uses `.cache/sources`.

## Decisions

| # | Question | Options | Choice |
| --- | --- | --- | --- |
| 1 | What is one source? | per manifest key; per repository | per manifest key, the unit trust and the manifest already use |
| 2 | Which sources get an adapter? | the ten single-value ones; all 13 keys | the ten |
| 3 | What is the interface? | names plus `fetch`, `check`, `record`; a declared list of cache parts | names plus three functions |
| 4 | How does a fake work? | replaces `fetch` and skips the cache; stays a cache fetcher | replaces `fetch`, still checked |
| 5 | Where does the record live? | in the source's file; in `manifest.ts` | in the source's file, one helper for the four alike |
| 6 | Where does the adapter end? | raw checked value; built reader | raw checked value |
| 7 | How is Serebii built? | five entries, assembled once; one merged entry | five entries, keys unchanged |
| 8 | What is Serebii's `retrieved`? | newest entry; main extract | newest entry, a deliberate change with no effect today |
| 9 | How many build tickets? | two; one; one per source | two, plus the golden fix from 11 |
| 10 | ADR and glossary? | glossary only; both | glossary only |
| 11 | `golden --fixtures` on the real cache? | own task; inside the adapter ticket | own task, since PokeAPI's fake still uses the cache |
| 12 | Where does the code sit? | existing source files plus a registry; new folder | existing files plus a registry |
| 13 | Who trims the sprite tree? | the script; an adapter hook | the script |
| 14 | Seed names and fetch order? | keep; derive from keys | keep |

The subagent raised three points the main thread corrected or settled. The fakes' date need not match the committed manifest, because a fixture build never writes it. `pkmn` and `champions` stay outside the registry. The golden fix does not have to land first, because the adapter ticket compares real offline builds and not golden files.

## Build tickets

### 1. Give each fetched source one adapter

Type `task`, blocked by "What does a source adapter own?".

Build the interface, registry and ten adapters as that ticket's Answer says, and derive the build, manifest, seeds, fakes, fixtures, CLI names and trim loop from the registry. Serebii's patching may move as it is, without its fake branch. Unit tests that cover caching pass a replacement reader to the source's own fetch function, so the cache path stays tested. Update "Tiering a source" in `docs/maintaining.md`.

Done when:

- No per-source `fetchX` field is left on `BuildEnv` or `FetchDeps`.
- `--refresh` names, cache folders, cache keys and seed names are unchanged, and a test holds the names.
- A test holds the manifest's key order, and a manifest key with no `SOURCE_TRUST` entry still fails the typecheck.
- A build with `--offline` on a copy of the filled source cache gives the same `data/` and source manifest, byte for byte, before and after.
- Typecheck, `bun test tests` and `docs:check` pass.

### 2. Build the Serebii value once from its five cache entries

Type `task`, blocked by "Give each fetched source one adapter".

Read the five entries and assemble the value with no mutation and no "if missing" guard. Make `effects`, `styles` and `moveEffects` required in `SerebiiData`. Keep every emptiness check, the four page hashes added after the extract, and the sorted `pages`. Set `retrieved` to the newest entry's date.

Done when:

- The five cache keys are unchanged, and an `--offline` build on a copy of the filled cache makes no request.
- `data/` and the source manifest match, byte for byte, before and after.
- A test covers `retrieved` when one part is newer than the extract.

### 3. Give the golden fixture build its own cache

Type `task`, no blockers.

`bun run golden --write --fixtures` uses `.cache/sources`. With a filled cache it reads real extracts instead of the fixtures. With an empty one it leaves fixture values at real keys, and the next real build reads them. Use a temporary cache, as `scripts/build-fixtures.ts` does.

Done when a `--fixtures` run neither reads nor writes `.cache/sources`, and a test holds that.

### Existing ticket to change

"Type the pipeline step inputs and load each reader once" should also be blocked by "Give each fetched source one adapter". The adapters type the raw seeds, so it keeps the step outputs and the readers.

## Audit

Single mode: Gemini's weekly quota was used up and Copilot had 17 credits, under the 20 a seat needs. Round 1: Claude seat (`haiku`) APPROVE, 8. Two minor problems, neither changed the work:

- Declined: the interface does not name Serebii's part readers for tests (`fetchStyles`, `fetchMoveEffects`, `fetchDrops`). They are arguments of the source's own fetch function, which the first build ticket covers, and callers of the adapter never see them.
- Rebutted: the seat had not read how Bulbapedia sets `retrieved`. `fetchBulbapediaSource` keeps the newest `fetchedAt` of its page entries and takes `retrieved` from it.

Not run: `docs:check`, typecheck and tests. This worktree has no `node_modules`, and only Markdown changed. Skipped: `deslop`, since there is no code. The commit gate was skipped as the master's brief says.
