# Decision report: Give each fetched source one adapter

Auto mode. All decisions below were made by the implementer (main thread); the design came from [ticket 003](../tickets/003-one-adapter-per-source.md).

| Question | Options | Choice |
| --- | --- | --- |
| Where do the replacement readers for cache tests live? | keep each source's `Deps` interface; new `(cache, read)` signature | kept the interfaces, so tests and signatures barely move |
| Where does `check` live? | in the adapter only; also inside `fetch` | adapter only, except Serebii, whose fetch also runs it before the drops patch reads `value.arceus` |
| Order of `SOURCE_GROUPS` | keep the old literal; derive from the registry | derived (`pokeapi`, then manifest order); only the `--help` and error text order changes |
| Bulbapedia's `fetchBulbapedia` argument | keep; remove | removed with its one test, since a build fake now replaces `fetch` whole |
| Fake fetch date | today; constant | constant `2026-01-01`; only fixture builds see it |
| Type of the raw seeds | add a `RawSeeds` map; leave | left to ticket 004; the registry already types each value (`ValueOf`) |

## Evidence

- `bun run typecheck` clean; `bun test tests` 1755 pass, 12 skip, 0 fail; `docs:check` passes (after `compile`, with the built `data/`); release fingerprint current; `api-report` unchanged.
- Offline builds before and after, on a copy of a filled source cache: `diff -r` of `data/` and of the manifests is empty. The main checkout's `.cache/sources` could not be used (an offline build on it misses a Bulbapedia entry), so the copy came from another session's scratchpad cache.
- Removing `almars` from `SOURCE_TRUST` gives `sourceTrust.ts(43,7): error TS2322`, so the compile check still holds.

## Audit

Single mode (Gemini weekly quota used up, Copilot 17 credits). `deslop` was a self-review of the diff, without loading the skill, because the thread was near its context limit. Round 1: Claude seat (`haiku`) APPROVE, 8. Four minor problems:

- Declined: `SOURCE_GROUPS` order changed. Names are unchanged and the order only shows in help text.
- Declined: `fixtureSources` casts to `Fakes`. Fixtures were already unchecked casts, and the build runs `check` on them.
- Rebutted: no test for the missing-trust-entry typecheck. Verified by the probe above.
- Rebutted: no test for the fake path. Every fixture build in `tests/gate/pipeline.test.ts` goes through it.

The commit gate was skipped, as the master's brief says. CI was not run.
