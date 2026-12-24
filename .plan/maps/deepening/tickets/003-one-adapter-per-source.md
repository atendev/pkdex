---
type: grilling
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# What does a source adapter own?

## Question

One source is spread over `scripts/pipeline/sources.ts`, `steps.ts`, `build.ts`, the manifest and `fixtureSources.ts`, and Serebii patches later cache entries onto its main extract (`scripts/history/serebiiSource.ts:918-957`). Decide what one adapter per source declares (fetch, fake, record) and add the build tickets. The trust table stays in `sourceTrust.ts` (ADR 0006).

## Answer

A source is one upstream under one key of the source manifest. Ten sources get an adapter: sprites, showdown, zaTextport, pkhex, pkhexWild, xdCode, pret, almars, serebii and bulbapedia. Each has one seed, one value and one fixture file. PokeAPI has 28 seeds and a GraphQL client as its seam, so it stays a module of its own. `pkmn` and `champions` are not fetched, so they stay record-only in `manifest.ts`.

**What an adapter declares**

```ts
interface Fetched<V> { value: V; fetchedAt: string }

interface SourceAdapter<V, R> {
  refresh: string;                          // the `--refresh` name and the cache folder, as today
  seed: string;                             // the name steps read, as today
  fixture: string;                          // file name under tests/fixtures/pipeline, never read by the adapter
  fetch(cache: SourceCache): Promise<Fetched<V>>;
  check(value: V): void;                    // throws on an unsound value
  record(fetched: Fetched<V>): R;           // its source manifest entry
}
```

- **Fetch** hides how many cache entries a source has. Every cache key stays byte for byte, so no source is requested again.
- **Fake** replaces `fetch` whole. One `fakes` map, keyed by manifest key, takes the place of the ten `fetchX` fields on `BuildEnv` and `FetchDeps`. A fake returns a `Fetched` value with a constant date and skips the cache. The build runs `check` on fetched and fake values alike.
- **Record** moves the licence, the terms findings and the entry's type into the source's file. zaTextport, pkhex, pkhexWild and xdCode share one helper, because their entries differ only in SPDX name and licence file. `SourceManifest` is its fixed keys plus a map derived from the adapters, and the committed key order stays.
- **Trust** stays in `sourceTrust.ts` (ADR 0006). A key with no entry must still fail the typecheck.
- **The end of the adapter** is the raw, checked value. Reader classes (`Almars`, `Pret`, `XdCode`), the join tables and the cross-source checks stay in the steps, because they need built ids. The registry gives each raw seed its type, which covers the raw-seed part of "Type the pipeline step inputs and load each reader once".

**Where it sits.** The interface is a small module of its own. Each `scripts/history/<x>Source.ts` exports its adapter, and the sprite tree gets a small file. `scripts/pipeline/adapters.ts` lists them in manifest order. `SOURCE_GROUPS`, the ten seeds, `FetchedSources`, the manifest loop, `fixtureSources` and the save loop of `trim-fixtures.ts` derive from that list.

**Serebii** reads its five cache entries (`extract`, `effects`, `styles`, `move-effects`, `drops`) and builds the value once, with no patching and no "if missing" guard. Its `retrieved` becomes the newest of the five dates, as Bulbapedia's already is. All five are 2026-12-24 now, so the committed manifest does not change.

**Excluded:** one interface for all 13 manifest keys (it would need optional parts that only PokeAPI uses), a declared list of cache parts (it shows callers what `fetch` can hide), one merged Serebii entry (about 495 requests again), a trim hook on the adapter (only the sprite tree would use it), and an ADR (this is internal and easy to undo). `CONTEXT.md` gains "Source" and "Source adapter".

**Build tickets:** three, with full text in the [decision report](../assets/003-one-adapter-per-source-report.md#build-tickets). "Type the pipeline step inputs and load each reader once" must also wait for the first.

Timing: wall 3m, active 3m, user 0s, wait 0s, blocked 0s | grill 2m, audit 37s (1 round) | tools 39 (5 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 183k | cost $2.08 opus-5-6 + $0.01 haiku-5-5 + $0.17 sonnet-5-5
