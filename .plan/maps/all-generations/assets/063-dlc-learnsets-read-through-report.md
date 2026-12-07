# Decision report: Serve DLC learnsets from the base game

Task ticket, built on 2026-12-06. Behaviour was settled by [Decide whether Mega Dimension serves the Z-A learnsets](../tickets/061-mega-dimension-za-learnsets.md). The decisions below are the implementer's.

Gate used: the wayfinder-runner council audit, full three-seat. The master's brief replaced the commit question (commit every time), CI (skipped, master runs it) and the map edit (master adds the Decisions line). No separate requirements confirmation was asked for.

## Decisions

| # | Question | Options | Choice | Made by |
| --- | --- | --- | --- | --- |
| 1 | Name of the mapping field | `expansionOf`; `learnsetGroup`; `parentGroup` | `expansionOf`: it states a fact about the DLC group, follows the glossary's "downloadable expansion" and avoids "base game". Glossary term: Expanded group | implementer |
| 2 | Where the client resolves it | in `pickGroup`; separately in each call | `pickGroup`, so `learnsets.get`, `moves.learners`, machine items, `borrowedFrom` and pre-evolution egg moves all follow one group | implementer |
| 3 | What the machine check compares | raw PokeAPI rows; the built `machines.json` | raw rows, because only they hold the machine number | implementer |
| 4 | Does `learnsets.versionGroups` list DLC groups? | list them; leave them out and say so | leave them out: it lists groups that hold rows, and the ticket names only `get` and `learners`. Documented on the method and in the README | implementer |
| 5 | ADR 0002 rejects parent links for DLC groups | leave it; add the exception | added one sentence: the rejection is about values, learnsets read through | implementer |

## Verification

- `tsc` clean, `bun test --timeout 30000 tests` 1065 pass, 0 fail.
- Schema fingerprint regenerated (`expansionOf` added) and `docs:check` clean after a build.
- `build:fixtures` succeeds and writes `expansionOf` on the five DLC groups.
- `checkDlcGroups` over the pipeline fixtures (2,508 machine rows, 221 of them in DLC groups) gives no findings. No full real-data build was run.

## Audit

