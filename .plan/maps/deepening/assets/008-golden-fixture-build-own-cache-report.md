# Decision report: give the golden fixture build its own cache

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| How does a fixture golden run get its cache? | copy `build-fixtures.ts` · shared helper | `withFixtureCache` in `scripts/pipeline/fixtureSources.ts`, used by both entry points | implementer |
| What does `--cache` do beside `--fixtures`? | honour it · override it silently · refuse it | refuse with usage and exit 2: honouring it could point at `.cache/sources`, and a silent override hides the flag | implementer |
| How does the test hold it? | inject a fake build · plant a file at `.cache/sources` in a temp root | planted file, so any read or write of the shared cache throws. `main` takes an optional `root` for this | implementer |

## Evidence

- `bun test tests`: 1755 pass, 12 skip, 0 fail. Typecheck, `release fingerprint --check`, `docs:check` and `api-report` clean.
- Passing `cli` without the temporary cache makes the new test fail.
- A full `bun run golden --write --fixtures` with a plain file at `.cache/sources` succeeded, left the file untouched and rewrote no golden file.

## Audit

Single mode (Gemini weekly quota used up, Copilot at 17 credits). Claude seat on haiku, round 1: APPROVE, 8.

Declined, minor: the test would not catch a cache path resolved against the process cwd. `build.ts` resolves the cache against `root`, and `golden` passes an absolute temporary path.

## Gates skipped

Requirements and implementation notes confirmations (runner override). No commit question (master brief).

## Surfaced

Real and fixture golden runs share `.cache/golden/manifests`, so a fixture run after a real one should fail the shrink check. Read from the code, not reproduced.
