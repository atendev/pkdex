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
