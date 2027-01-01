---
type: task
blocked_by: []
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T13:45:46Z
---

# Fix the two release tests a real build would fail

## Question

The build writes `data/special/index.json`, but `INDEXED_TYPES` in `scripts/release/packed.ts` lacks `special`, so `tests/client/pack.test.ts` should fail in `release.yml`. CI skips it because it builds no `data/`. Also check the sprite test that [Ship one-time Pokémon and event gifts](./017-one-time-pokemon.md) saw fail on a stale local sprite list.

Ticket 037 found that `INDEXED_TYPES` lacks `battle-facilities` and `shops` as well as `special`.

## Done when

- [ ] Both tests pass against built data, and type check and `bun run docs:check` pass
