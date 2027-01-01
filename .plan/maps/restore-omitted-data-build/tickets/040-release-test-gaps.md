---
type: task
blocked_by: []
assets: [../assets/040-release-test-gaps-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T13:45:46Z
---

# Fix the two release tests a real build would fail

## Question

The build writes `data/special/index.json`, but `INDEXED_TYPES` in `scripts/release/packed.ts` lacks `special`, so `tests/client/pack.test.ts` should fail in `release.yml`. CI skips it because it builds no `data/`. Also check the sprite test that [Ship one-time Pokémon and event gifts](./017-one-time-pokemon.md) saw fail on a stale local sprite list.

Ticket 037 found that `INDEXED_TYPES` lacks `battle-facilities` and `shops` as well as `special`.

## Done when

- [x] Both tests pass against built data, and type check and `bun run docs:check` pass

## Answer

Both tests pass against built data. `INDEXED_TYPES` now lists `battle-facilities`, `shops` and `special`. The sprite test needed no change: it passes with a freshly fetched sprite list.

A real build also failed before either test: Xerneas's Neutral appearance and its forme both claimed the Dream World picture, which shows Active Mode. [Ticket 036](./036-appearances-pokeathlon.md) had only run the fixture build. An appearance now drops a picture its forme took from the `pokemon` row because the default look has none. Details and checks are in the [report](../assets/040-release-test-gaps-report.md).
