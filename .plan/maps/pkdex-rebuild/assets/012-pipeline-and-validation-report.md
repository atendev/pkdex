# Decision report: Pipeline architecture and validation gate

Ticket: [012-pipeline-and-validation](../tickets/012-pipeline-and-validation.md). The run used auto mode. The main thread wrote two rounds of questions with options and a recommendation for each. A Sonnet grilling subagent answered them. The council ran in single mode, with one Claude seat on Haiku. It approved in round 2 with a score of 8. The Gemini and GPT seats were skipped.

Gates this child skipped under the master's brief: the Jev audit (the parent ran it), the commit-gate question (the brief says commit every time), CI (steps 6 and 7), and the map update (the master writes Decisions).

## Decisions

Unless a decision says otherwise, the main thread recommended the choice and the grilling subagent accepted it.

### Round 1

1. **Pipeline structure.** The options were (a) the numbered phases in a new order, (b) a declared step graph, or (c) four fixed stages (fetch, transform, validate, write) with transform as a step graph. The choice was (c). Transform is pure over the source cache, a cycle fails the build, and steps never read the output directory. `--phase` goes away. The subagent added `--only <step>`, a dev flag that runs a step and its dependencies and never writes.
2. **Raw source caching.** The options were (a) no cache, (b) a gitignored cache plus a committed source manifest, or (c) committing the raw responses. The choice was (b). The subagent added that the manifest holds the only fetch dates and that a manifest diff signals a source change. Option (c) lost on size.
3. **Deterministic output.** The options were schema key order or alphabetical keys. The choice was schema key order, by serializing the validator's parsed output. Records sort by code-unit compare on ID, every array gets a documented order, data files hold nothing run-dependent, and a test builds twice and compares hashes.
4. **What blocks a write.** The checks are schema, referential integrity, domain invariants, source completeness, golden fixtures and shrink. There are two severities, `error` and `report`. For counts, the options were hand-written thresholds or deltas against the previous build. The choice was deltas, where a shrink fails unless excused. The subagent added that CI excuses a shrink only through an acceptance file with a reason, and that `--allow-shrink` is for local runs.
5. **Severity of the handed-on checks.** The @pkmn learnset cross-check is `report`. The mega learn-row check is an `error` unless an exception lists the forme. A `machine` row with no machine is an `error`. All exceptions files share one format: key, reason and date. The subagent added a schema-checked loader, so a malformed entry is an `error`.
6. **Tests.** The count tests and the positional DSL are deleted. Five suites replace them: transform unit tests, the validator over committed output, golden records, the determinism test, and the `toId` lint test. Golden records run both in the build gate and as a test. The subagent added the coverage list for the golden set (Gen 1, a mega, a regional form, gender-fixed, a branching evolution, a TM learn). It also required CI to run `bun test` and left that wiring to Release and versioning.
7. **Fetch robustness.** One GraphQL wrapper with a timeout, bounded retries, a generic User-Agent, `order_by`, paging and a count assertion on every query. The subagent added that exhausted retries fail the build.

### Round 2

The grilling subagent raised these questions in round 1. The main thread wrote options for them.

1. **Schema source.** One runtime schema per entity, with TS types inferred from it, key-ordered output and JSON Schema export. The validator takes no generation parameter. The subagent turned "no hard-coded Gen 9 values outside golden fixtures" into an explicit rule.
2. **Staging and swap.** Write to a staging directory, then swap it in with renames. The subagent added that staging sits on the same filesystem and that a stale staging directory is deleted at the next start.
3. **Previous counts.** The options were reading the previous output from git or from a committed build manifest. The choice was the build manifest, read before any write. A missing manifest skips the shrink check.
4. **@pkmn snapshot.** The lockfile pins @pkmn and the source manifest records its version. The subagent added that a mismatch between the installed and locked versions fails the build.
5. **Build report.** JSON and Markdown in a gitignored `.cache/reports/`, uploaded by CI and never committed. The subagent added that failed runs write it too.
6. **Data in git.** This depends on Distribution shape, so the Answer states an assumption with a fallback instead of deciding.
7. **Source fixtures.** A small committed set of real responses for offline tests. The subagent added one broken row per `error` check, so each check has a test that proves it fails the build.
8. **Sprite existence checks.** This depends on Sprite model, so the Answer states an assumption. Any network check runs in fetch and is cached. A network error never records a sprite as missing.
9. **Offline mode.** `--offline` fails on a missing cache entry. The subagent added that `--offline` and `--refresh` can't be combined.
10. **Build-code identity.** The main thread recommended recording the build-code commit in the source manifest. The subagent chose the build report instead, because a commit hash in a committed manifest changes on every commit. Comparing source manifests tells code changes from source changes.

## Audit

| Round | Seat | Verdict | Score | Problems |
| --- | --- | --- | --- | --- |
| 1 | claude (haiku) | APPROVE | 8 | 2 minor |
| 2 | claude (haiku) | APPROVE | 8 | 1 minor |

Ledger:
- R1-1, minor. The size claim for rejecting committed raw responses had no citation. Fixed: the Answer now cites the 81 MB minified learnset figure from ticket 005.
- R1-2, minor. The mega check didn't say rows are dropped only after the check passes. Fixed: the Answer now has that sentence.
- R2-1, minor. The 72 MB `data/` figure had no citation in the ticket. Declined: `du -sh data` measured 72 MB in this run, and the figure is only a comparison.

## Assumptions handed to parallel tickets

- Distribution shape: built output stays committed. The Answer gives a fallback if it moves out of git.
- Sprite model: any existence check runs in the fetch stage and is cached.
