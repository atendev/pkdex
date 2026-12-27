---
type: task
blocked_by: [3]
claimed_by: wfm-deepening-master-1798100375
---

# Give each fetched source one adapter

## Question

Build the interface, registry and ten adapters as the Answer in [What does a source adapter own?](./003-one-adapter-per-source.md) says, and derive the build, manifest, seeds, fakes, fixtures, CLI names and trim loop from the registry. Serebii's patching may move as it is, without its fake branch. Unit tests that cover caching pass a replacement reader to the source's own fetch function, so the cache path stays tested. Update "Tiering a source" in `docs/maintaining.md`.

Done when:

- No per-source `fetchX` field is left on `BuildEnv` or `FetchDeps`.
- `--refresh` names, cache folders, cache keys and seed names are unchanged, and a test holds the names.
- A test holds the manifest's key order, and a manifest key with no `SOURCE_TRUST` entry still fails the typecheck.
- A build with `--offline` on a copy of the filled source cache gives the same `data/` and source manifest, byte for byte, before and after.
- Typecheck, `bun test tests` and `docs:check` pass.

## Answer

Built. `scripts/pipeline/adapter.ts` holds the interface, `adapters.ts` the registry of ten, and each source file exports its adapter (`spriteSource.ts` for the sprite tree). Build, manifest, seeds, fakes, `--refresh` names and the trim loop derive from the registry. `data/` and the source manifest match before and after, byte for byte. See the [decision report](../assets/006-one-adapter-per-fetched-source-report.md).

Timing: wall 10m, active 10m, user 0s, wait 0s, blocked 0s | grill 9m, audit 1m (1 round) | tools 38 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 190k | cost $1.34 sonnet-5-6 + $0.01 haiku-5-5
